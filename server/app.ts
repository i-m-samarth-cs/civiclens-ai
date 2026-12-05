import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import multer from 'multer';
import { z } from 'zod';
import {
  CATEGORY_OPTIONS,
  DEPARTMENT_OPTIONS,
  STATUS_ORDER,
} from '../shared/constants.js';
import type {
  AIAnalysisResult,
  AffectedCommunity,
  DuplicateMatchCandidate,
  IssueCategory,
  IssueStatus,
  PriorityLevel,
  SupportedLanguage,
} from '../shared/types.js';
import { config } from './config.js';
import {
  optionalAuth,
  requireAuth,
  requireOfficer,
} from './middleware/auth.js';
import {
  analyzeCivicIssueImage,
  compareDuplicateImages,
  generateHighPrioritySummary,
  verifyRepairWithGemini,
} from './services/gemini.js';
import {
  isValidUploadFilename,
  readStoredImage,
  saveUploadedImage,
} from './services/storage.js';
import {
  addCitizenEvidence,
  createIssue,
  findNearbyActiveIssues,
  getDashboardStats,
  getIssueById,
  getRawIssueForServer,
  listIssues,
  listRepairQueue,
  listUserNotifications,
  saveRepairVerification,
  toggleFollowIssue,
  toggleSupportVote,
  updateIssueByOfficer,
  updateUserLanguage,
  upsertUserProfile,
  voteRepairVerification,
} from './services/store.js';
import { sanitizeMultilineText, sanitizeText } from './utils/sanitize.js';

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] || '' : val || '';
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadBytes,
    files: 1,
  },
});

const CATEGORY_SET = new Set<string>(CATEGORY_OPTIONS.map((c) => c.value));
const AFFECTED_SET = new Set<string>([
  'women',
  'senior_citizens',
  'persons_with_disabilities',
  'children',
  'commuters',
  'general_public',
]);

export function createApp(): express.Express {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            'https://apis.google.com',
            'https://www.gstatic.com',
          ],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://*.tile.openstreetmap.org',
            'https://tile.openstreetmap.org',
            'https://*.basemaps.cartocdn.com',
          ],
          connectSrc: [
            "'self'",
            'https://identitytoolkit.googleapis.com',
            'https://securetoken.googleapis.com',
            'https://*.googleapis.com',
            'https://nominatim.openstreetmap.org',
          ],
          frameSrc: [
            "'self'",
            'https://*.firebaseapp.com',
            'https://accounts.google.com',
          ],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use(
    cors((req, callback) => {
      const origin = req.header('Origin');
      if (!origin || config.nodeEnv === 'development') {
        callback(null, { origin: true, credentials: true });
        return;
      }
      const host = req.header('Host');
      const sameHostHttps = host ? `https://${host}` : '';
      const sameHostHttp = host ? `http://${host}` : '';
      const allowed =
        origin === config.appOrigin ||
        origin === sameHostHttps ||
        origin === sameHostHttp;
      callback(null, { origin: allowed, credentials: true });
    })
  );

  app.use(express.json({ limit: '1mb' }));

  const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.nodeEnv === 'test',
  });

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 25,
    message: {
      error: 'Too many AI requests. Please wait a moment and try again.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.nodeEnv === 'test',
  });

  app.use('/api', generalLimiter);

  // Health Check for Cloud Run
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'civiclens-ai',
      projectId: config.firebase.projectId,
      geminiConfigured: Boolean(config.geminiApiKey),
      firebaseConfigured: config.firebase.configured,
      timestamp: new Date().toISOString(),
    });
  });

  // Public runtime metadata (no secrets)
  app.get('/api/config/public', (_req, res) => {
    res.json({
      firebaseConfigured: config.firebase.configured,
      geminiConfigured: Boolean(config.geminiApiKey),
      duplicateRadiusMeters: config.duplicateRadiusMeters,
      priorityWeights: config.priorityWeights,
    });
  });

  app.get('/api/auth/me', requireAuth, async (req, res, next) => {
    try {
      const u = req.user!;
      const profile = await upsertUserProfile({
        uid: u.uid,
        displayName: u.displayName,
        role: u.role,
        department: u.department,
      });
      res.json({ user: profile });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/auth/language', requireAuth, async (req, res, next) => {
    try {
      const schema = z.object({
        preferredLanguage: z.enum(['en', 'hi', 'mr']),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Unsupported language.' });
        return;
      }
      await updateUserLanguage(req.user!.uid, parsed.data.preferredLanguage);
      res.json({ preferredLanguage: parsed.data.preferredLanguage });
    } catch (err) {
      next(err);
    }
  });

  // Safe image serving from Firebase Cloud Storage
  app.get('/api/uploads/:filename', async (req, res, next) => {
    try {
      const filename = paramStr(req.params.filename);
      if (!isValidUploadFilename(filename)) {
        res.status(400).json({ error: 'Invalid filename.' });
        return;
      }
      const stored = await readStoredImage(filename);
      if (!stored) {
        res.status(404).json({ error: 'Image not found.' });
        return;
      }
      res.setHeader('Content-Type', stored.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(stored.buffer);
    } catch (err) {
      next(err);
    }
  });

  // CivicSnap: Multimodal AI Image Analysis
  app.post(
    '/api/ai/analyze-issue',
    requireAuth,
    aiLimiter,
    upload.single('image'),
    async (req, res, next) => {
      try {
        if (!req.file) {
          res.status(400).json({ error: 'Please upload or capture an image.' });
          return;
        }
        const langRaw =
          typeof req.body?.language === 'string' ? req.body.language : 'en';
        const language: SupportedLanguage =
          langRaw === 'hi' || langRaw === 'mr' ? langRaw : 'en';
        const userNote =
          typeof req.body?.note === 'string' ? req.body.note : '';

        const stored = await saveUploadedImage(req.file.buffer);
        const result = await analyzeCivicIssueImage(
          stored.buffer,
          stored.mimeType,
          userNote,
          language
        );

        res.json({
          imageUrl: stored.imageUrl,
          analysis: result.analysis,
          aiError: result.aiError,
        });
      } catch (err) {
        if (err instanceof Error && err.message.includes('Unsupported')) {
          res.status(400).json({ error: err.message });
          return;
        }
        next(err);
      }
    }
  );

  // CivicMerge: Nearby Duplicate Detection & Visual Comparison + Recurring Match Check
  app.post(
    '/api/issues/check-duplicates',
    requireAuth,
    aiLimiter,
    async (req, res, next) => {
      try {
        const schema = z.object({
          lat: z.number().min(-90).max(90),
          lng: z.number().min(-180).max(180),
          category: z.string().optional(),
          title: z.string().max(200).optional(),
          imageUrl: z.string().max(200).optional(),
          radiusMeters: z.number().min(25).max(500).optional(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          res
            .status(400)
            .json({ error: 'Invalid location coordinates for duplicate check.' });
          return;
        }

        const radius = parsed.data.radiusMeters ?? config.duplicateRadiusMeters;
        const nearbyActive = await findNearbyActiveIssues(
          parsed.data.lat,
          parsed.data.lng,
          radius,
          req.user!.uid,
          false
        );

        const nearbyResolved = await findNearbyActiveIssues(
          parsed.data.lat,
          parsed.data.lng,
          radius,
          req.user!.uid,
          true
        );

        let visualMatches = new Map<
          string,
          { likelihood: number; reason: string }
        >();
        if (
          parsed.data.imageUrl &&
          parsed.data.imageUrl.startsWith('/api/uploads/') &&
          nearbyActive.length > 0
        ) {
          const uploadedImg = await readStoredImage(parsed.data.imageUrl);
          if (uploadedImg) {
            visualMatches = await compareDuplicateImages(
              uploadedImg.buffer,
              uploadedImg.mimeType,
              nearbyActive
            );
          }
        }

        const queryTitleWords = new Set(
          sanitizeText(parsed.data.title || '', 200)
            .toLowerCase()
            .split(/\s+/)
            .filter((w) => w.length > 3)
        );

        const candidates: DuplicateMatchCandidate[] = nearbyActive.map(
          ({ issue, distanceMeters }) => {
            const categoryMatch = Boolean(
              parsed.data.category && issue.category === parsed.data.category
            );
            const candWords = issue.title.toLowerCase().split(/\s+/);
            const overlapCount = candWords.filter((w) =>
              queryTitleWords.has(w)
            ).length;
            const textBonus = Math.min(20, overlapCount * 7);
            const proximityScore = Math.max(
              0,
              Math.round((1 - distanceMeters / (radius + 10)) * 55)
            );
            const visual = visualMatches.get(issue.id);

            let similarityScore =
              proximityScore + (categoryMatch ? 25 : 0) + textBonus;
            if (visual) {
              similarityScore = Math.round(
                similarityScore * 0.45 + visual.likelihood * 0.55
              );
            }
            similarityScore = Math.min(100, Math.max(0, similarityScore));

            const recommendedAction =
              similarityScore >= 65
                ? 'support_existing'
                : similarityScore >= 40
                  ? 'possible_duplicate'
                  : 'distinct';

            const matchReason = visual
              ? `${distanceMeters}m away${categoryMatch ? ', same category' : ''}. Visual check: ${visual.reason}`
              : `${distanceMeters}m away${categoryMatch ? ' with matching category' : ' nearby'}.`;

            return {
              issue,
              distanceMeters,
              categoryMatch,
              similarityScore,
              visualMatchConfidence: visual?.likelihood,
              matchReason,
              recommendedAction,
            };
          }
        );

        candidates.sort((a, b) => b.similarityScore - a.similarityScore);

        const recurringHistorical = nearbyResolved
          .filter(
            (r) =>
              !parsed.data.category || r.issue.category === parsed.data.category
          )
          .slice(0, 3);

        res.json({
          radiusMeters: radius,
          candidates: candidates.slice(0, 5),
          recurringHistorical,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // List Issues
  app.get('/api/issues', optionalAuth, async (req, res, next) => {
    try {
      const q = req.query;
      const lat =
        typeof q.lat === 'string' && q.lat !== '' ? Number(q.lat) : undefined;
      const lng =
        typeof q.lng === 'string' && q.lng !== '' ? Number(q.lng) : undefined;

      const issues = await listIssues(req.user?.uid ?? null, {
        category:
          typeof q.category === 'string' &&
          (q.category === 'all' || CATEGORY_SET.has(q.category))
            ? (q.category as IssueCategory | 'all')
            : 'all',
        status:
          typeof q.status === 'string'
            ? (q.status as IssueStatus | 'all' | 'active')
            : 'all',
        priority:
          typeof q.priority === 'string'
            ? (q.priority as PriorityLevel | 'all')
            : 'all',
        department: typeof q.department === 'string' ? q.department : 'all',
        safetyOnly: q.safetyOnly === 'true',
        accessibilityOnly: q.accessibilityOnly === 'true',
        urgentOnly: q.urgentOnly === 'true',
        search: typeof q.search === 'string' ? q.search : '',
        mineOnly: q.mineOnly === 'true',
        supportedOnly: q.supportedOnly === 'true',
        followingOnly: q.followingOnly === 'true',
        sort:
          q.sort === 'distance' ||
          q.sort === 'support' ||
          q.sort === 'recent' ||
          q.sort === 'priority'
            ? q.sort
            : 'priority',
        lat: Number.isFinite(lat) ? lat : undefined,
        lng: Number.isFinite(lng) ? lng : undefined,
      });

      res.json({ issues });
    } catch (err) {
      next(err);
    }
  });

  // Database-derived Statistics
  app.get('/api/stats', async (_req, res, next) => {
    try {
      const stats = await getDashboardStats();
      res.json({ stats });
    } catch (err) {
      next(err);
    }
  });

  // Single Issue Details
  app.get('/api/issues/:id', optionalAuth, async (req, res, next) => {
    try {
      const issue = await getIssueById(
        paramStr(req.params.id),
        req.user?.uid ?? null
      );
      if (!issue) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }
      res.json({ issue });
    } catch (err) {
      next(err);
    }
  });

  // Create Complaint
  app.post(
    '/api/issues',
    requireAuth,
    upload.single('image'),
    async (req, res, next) => {
      try {
        const body = req.body || {};
        const lat = Number(body.lat);
        const lng = Number(body.lng);

        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          lat < -90 ||
          lat > 90 ||
          lng < -180 ||
          lng > 180
        ) {
          res
            .status(400)
            .json({ error: 'Valid latitude and longitude are required.' });
          return;
        }

        const title = sanitizeText(body.title, 140);
        const description = sanitizeMultilineText(body.description, 1500);
        if (title.length < 4 || description.length < 8) {
          res.status(400).json({
            error:
              'Please provide a descriptive title (min 4 chars) and description (min 8 chars).',
          });
          return;
        }

        const category: IssueCategory = CATEGORY_SET.has(body.category)
          ? body.category
          : 'other';

        const language: SupportedLanguage =
          body.language === 'hi' || body.language === 'mr' ? body.language : 'en';

        let primaryImageUrl = '';
        if (req.file) {
          const saved = await saveUploadedImage(req.file.buffer);
          primaryImageUrl = saved.imageUrl;
        } else if (
          typeof body.imageUrl === 'string' &&
          body.imageUrl.startsWith('/api/uploads/') &&
          isValidUploadFilename(body.imageUrl.slice('/api/uploads/'.length))
        ) {
          primaryImageUrl = body.imageUrl;
        } else {
          res.status(400).json({
            error: 'A valid complaint photograph is required.',
          });
          return;
        }

        let parsedAffected: AffectedCommunity[] = ['general_public'];
        try {
          const rawAffected =
            typeof body.affectedCommunities === 'string'
              ? JSON.parse(body.affectedCommunities)
              : body.affectedCommunities;
          if (Array.isArray(rawAffected)) {
            const valid = rawAffected.filter((a) => AFFECTED_SET.has(a));
            if (valid.length > 0) parsedAffected = valid;
          }
        } catch {
          // keep default
        }

        const catMeta =
          CATEGORY_OPTIONS.find((c) => c.value === category) ||
          CATEGORY_OPTIONS[CATEGORY_OPTIONS.length - 1];

        let aiAnalysis: AIAnalysisResult = {
          title,
          description,
          category,
          recommendedDepartment:
            sanitizeText(body.department, 80) || catMeta.department,
          severityScore: 55,
          publicSafetyRiskScore: 50,
          vulnerableImpactScore: 45,
          affectedCommunities: parsedAffected,
          humanImpactSummary:
            sanitizeText(body.humanImpactSummary, 500) ||
            'Community members in this location may be affected.',
          suggestedAction: 'Field inspection requested.',
          explanation: 'Manual citizen complaint submission.',
          evidenceQuality: 'medium',
          uncertaintyNote: 'Submitted manually without automated AI assessment.',
          urgentHazard:
            body.urgentHazard === true || body.urgentHazard === 'true',
          isValidCivicIssue: true,
          source: 'unavailable',
          language,
        };

        try {
          const rawAi =
            typeof body.aiAnalysis === 'string'
              ? JSON.parse(body.aiAnalysis)
              : body.aiAnalysis;
          if (rawAi && typeof rawAi === 'object' && rawAi.source === 'gemini') {
            aiAnalysis = {
              ...aiAnalysis,
              ...rawAi,
              title: sanitizeText(rawAi.title || title, 140),
              description: sanitizeText(rawAi.description || description, 1500),
              category,
              affectedCommunities: parsedAffected,
              source: 'gemini',
              language,
            };
          }
        } catch {
          // keep manual record
        }

        const clampScore = (val: unknown, fallback: number) => {
          const num = Number(val);
          if (!Number.isFinite(num)) return fallback;
          return Math.min(100, Math.max(0, Math.round(num)));
        };

        const severityScore = clampScore(
          body.severityScore ?? aiAnalysis.severityScore,
          55
        );
        const publicSafetyRiskScore = clampScore(
          body.publicSafetyRiskScore ?? aiAnalysis.publicSafetyRiskScore,
          50
        );
        const vulnerableImpactScore = clampScore(
          body.vulnerableImpactScore ?? aiAnalysis.vulnerableImpactScore,
          45
        );
        const evidenceConfidenceScore =
          aiAnalysis.evidenceQuality === 'high'
            ? 90
            : aiAnalysis.evidenceQuality === 'low'
              ? 45
              : 70;
        const urgentHazard =
          body.urgentHazard === true || body.urgentHazard === 'true';

        const issue = await createIssue({
          title,
          description,
          language,
          category,
          department:
            typeof body.department === 'string' ? body.department : undefined,
          lat,
          lng,
          addressLabel:
            sanitizeText(body.addressLabel, 200) ||
            `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          wardOrArea: sanitizeText(body.wardOrArea, 80) || undefined,
          primaryImageUrl,
          reporterUid: req.user!.uid,
          reporterName: req.user!.displayName,
          reporterRole: req.user!.role,
          aiAnalysis,
          affectedCommunities: parsedAffected,
          humanImpactSummary:
            sanitizeText(
              body.humanImpactSummary || aiAnalysis.humanImpactSummary,
              500
            ) || 'Community members and pedestrians in this area may be affected.',
          priorityFactors: {
            severityScore,
            publicSafetyRiskScore,
            vulnerableImpactScore,
            evidenceConfidenceScore,
            urgentHazard,
          },
          clientSubmissionId:
            typeof body.clientSubmissionId === 'string'
              ? body.clientSubmissionId
              : undefined,
        });

        res.status(201).json({ issue });
      } catch (err) {
        next(err);
      }
    }
  );

  // CivicMerge Atomic Voting
  app.post('/api/issues/:id/support', requireAuth, async (req, res, next) => {
    try {
      const schema = z.object({
        action: z.enum(['support', 'remove']).optional(),
        preventedDuplicate: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid support payload.' });
        return;
      }

      const updated = await toggleSupportVote(
        paramStr(req.params.id),
        req.user!.uid,
        parsed.data
      );
      if (!updated) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }
      res.json({ issue: updated });
    } catch (err) {
      next(err);
    }
  });

  // Follow Toggle
  app.post('/api/issues/:id/follow', requireAuth, async (req, res, next) => {
    try {
      const updated = await toggleFollowIssue(
        paramStr(req.params.id),
        req.user!.uid
      );
      if (!updated) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }
      res.json({ issue: updated });
    } catch (err) {
      next(err);
    }
  });

  // Attach Additional Evidence
  app.post(
    '/api/issues/:id/evidence',
    requireAuth,
    upload.single('image'),
    async (req, res, next) => {
      try {
        let imageUrl = '';
        if (req.file) {
          const saved = await saveUploadedImage(req.file.buffer);
          imageUrl = saved.imageUrl;
        } else if (
          typeof req.body?.imageUrl === 'string' &&
          req.body.imageUrl.startsWith('/api/uploads/') &&
          isValidUploadFilename(req.body.imageUrl.slice('/api/uploads/'.length))
        ) {
          imageUrl = req.body.imageUrl;
        } else {
          res.status(400).json({ error: 'Please attach an evidence photo.' });
          return;
        }

        const caption =
          typeof req.body?.caption === 'string'
            ? req.body.caption
            : 'Additional angle from community supporter';
        const updated = await addCitizenEvidence(
          paramStr(req.params.id),
          imageUrl,
          caption,
          {
            uid: req.user!.uid,
            displayName: req.user!.displayName,
            role: req.user!.role,
          }
        );
        if (!updated) {
          res.status(404).json({ error: 'Complaint not found.' });
          return;
        }
        res.json({ issue: updated });
      } catch (err) {
        next(err);
      }
    }
  );

  // Citizen Confirm or Dispute Claimed Repair
  app.post(
    '/api/issues/:id/verification-vote',
    requireAuth,
    async (req, res, next) => {
      try {
        const schema = z.object({
          verificationId: z.string().min(3),
          decision: z.enum(['confirm', 'dispute']),
          reason: z.string().max(300).optional(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid verification feedback.' });
          return;
        }
        if (
          parsed.data.decision === 'dispute' &&
          (!parsed.data.reason || parsed.data.reason.trim().length < 4)
        ) {
          res.status(400).json({
            error: 'Please enter a short reason when disputing a repair.',
          });
          return;
        }

        const updated = await voteRepairVerification(
          paramStr(req.params.id),
          parsed.data.verificationId,
          req.user!.uid,
          parsed.data.decision,
          parsed.data.reason
        );
        if (!updated) {
          res
            .status(404)
            .json({ error: 'Repair verification record not found.' });
          return;
        }
        res.json({ issue: updated });
      } catch (err) {
        next(err);
      }
    }
  );

  app.get('/api/me/notifications', requireAuth, async (req, res, next) => {
    try {
      const notifications = await listUserNotifications(req.user!.uid);
      res.json({ notifications });
    } catch (err) {
      next(err);
    }
  });

  // ==========================================
  // Protected Municipal Officer Endpoints
  // ==========================================
  app.get(
    '/api/municipal/summary',
    requireAuth,
    requireOfficer,
    async (req, res, next) => {
      try {
        const [stats, allIssues, repairQueue] = await Promise.all([
          getDashboardStats(),
          listIssues(req.user!.uid, { sort: 'priority' }),
          listRepairQueue(),
        ]);
        const briefing = await generateHighPrioritySummary(allIssues);
        res.json({
          stats,
          briefing,
          repairQueue,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  app.patch(
    '/api/municipal/issues/:id',
    requireAuth,
    requireOfficer,
    async (req, res, next) => {
      try {
        const schema = z.object({
          status: z
            .enum([
              'reported',
              'under_review',
              'assigned',
              'in_progress',
              'repair_submitted',
              'resolved',
            ])
            .optional(),
          department: z.string().max(80).optional(),
          reason: z.string().max(300).optional(),
          priorityOverride: z
            .object({
              enabled: z.boolean(),
              level: z.enum(['low', 'moderate', 'high', 'critical']).optional(),
              score: z.number().min(0).max(100).optional(),
              reason: z.string().max(250).optional(),
            })
            .optional(),
        });
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid municipal update payload.' });
          return;
        }

        const issueId = paramStr(req.params.id);
        const existing = await getRawIssueForServer(issueId);
        if (!existing) {
          res.status(404).json({ error: 'Complaint not found.' });
          return;
        }

        if (parsed.data.status) {
          const curIdx = STATUS_ORDER.indexOf(existing.issue.status);
          const nextIdx = STATUS_ORDER.indexOf(parsed.data.status);
          const isReopen =
            (existing.issue.status === 'resolved' ||
              existing.issue.status === 'repair_submitted') &&
            nextIdx < curIdx;
          if (
            isReopen &&
            (!parsed.data.reason || parsed.data.reason.trim().length < 4)
          ) {
            res.status(400).json({
              error: 'A clear reason is required when reopening a complaint.',
            });
            return;
          }
        }

        if (
          parsed.data.department &&
          !DEPARTMENT_OPTIONS.includes(
            parsed.data.department as (typeof DEPARTMENT_OPTIONS)[number]
          )
        ) {
          res.status(400).json({ error: 'Invalid department selection.' });
          return;
        }

        if (
          parsed.data.priorityOverride?.enabled &&
          (!parsed.data.priorityOverride.reason ||
            parsed.data.priorityOverride.reason.trim().length < 4)
        ) {
          res.status(400).json({
            error:
              'An override reason is required when overriding CivicPulse priority.',
          });
          return;
        }

        const updated = await updateIssueByOfficer(
          issueId,
          { uid: req.user!.uid, displayName: req.user!.displayName },
          parsed.data
        );
        res.json({ issue: updated });
      } catch (err) {
        next(err);
      }
    }
  );

  // CivicVerify: Officer uploads After-Repair photo -> Gemini Before/After comparison
  app.post(
    '/api/municipal/issues/:id/verify-repair',
    requireAuth,
    requireOfficer,
    aiLimiter,
    upload.single('image'),
    async (req, res, next) => {
      try {
        if (!req.file) {
          res
            .status(400)
            .json({ error: 'Please upload an after-repair photo.' });
          return;
        }

        const issueId = paramStr(req.params.id);
        const existing = await getRawIssueForServer(issueId);
        if (!existing) {
          res.status(404).json({ error: 'Complaint not found.' });
          return;
        }

        const afterStored = await saveUploadedImage(req.file.buffer);
        const beforeImg = await readStoredImage(existing.issue.primaryImageUrl);

        let verificationResult;
        if (beforeImg) {
          verificationResult = await verifyRepairWithGemini(
            beforeImg.buffer,
            beforeImg.mimeType,
            afterStored.buffer,
            afterStored.mimeType,
            {
              title: existing.issue.title,
              description: existing.issue.description,
              category: existing.issue.category,
            }
          );
        } else {
          verificationResult = {
            verdict: 'unable_to_verify' as const,
            explanation:
              'After-repair photo uploaded, but original before-repair photo could not be loaded for automated comparison.',
            uncertaintyNote:
              'Please review photos manually. Visual inspection does not certify structural safety.',
            confidence: 0,
            source: 'unavailable' as const,
          };
        }

        const updated = await saveRepairVerification(
          issueId,
          { uid: req.user!.uid, displayName: req.user!.displayName },
          {
            beforeImageUrl: existing.issue.primaryImageUrl,
            afterImageUrl: afterStored.imageUrl,
            ...verificationResult,
          }
        );

        res.json({ issue: updated });
      } catch (err) {
        if (err instanceof Error && err.message.includes('Unsupported')) {
          res.status(400).json({ error: err.message });
          return;
        }
        next(err);
      }
    }
  );

  // Serve built frontend in production (or whenever dist/ exists)
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(path.join(distDir, 'index.html'))) {
    // Hashed Vite assets: immutable long cache
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
        fallthrough: false,
      })
    );

    // Other static files (icons, manifest, sw.js): never cache sw.js or index.html aggressively
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader(
              'Cache-Control',
              'no-cache, no-store, must-revalidate'
            );
          }
        },
      })
    );

    // Handle missing static files as 404 (never return HTML for missing CSS/JS/images!)
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      if (
        req.path.startsWith('/assets/') ||
        /\.(css|js|mjs|map|png|jpg|jpeg|webp|svg|ico|webmanifest)$/i.test(
          req.path
        )
      ) {
        res.status(404).end();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]:', err);
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.message });
      return;
    }
    const message =
      err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  });

  return app;
}
