import dotenv from 'dotenv';
import {
  DEFAULT_DUPLICATE_RADIUS_METERS,
  DEFAULT_PRIORITY_WEIGHTS,
} from '../shared/constants.js';
import type { PriorityWeights } from '../shared/types.js';

dotenv.config();

function parseNumber(val: string | undefined, fallback: number): number {
  if (!val) return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const projectId = (
  process.env.FIREBASE_PROJECT_ID ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  ''
).trim();

const storageBucket = (
  process.env.FIREBASE_STORAGE_BUCKET ||
  (projectId ? `${projectId}.firebasestorage.app` : '')
).trim();

const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY
  ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
  : undefined;

export const config = {
  port: parseNumber(process.env.PORT, 8080),
  nodeEnv: process.env.NODE_ENV || 'development',
  appOrigin: process.env.APP_ORIGIN || 'http://localhost:5173',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash').trim(),
  duplicateRadiusMeters: Math.max(
    25,
    parseNumber(
      process.env.DUPLICATE_RADIUS_METERS,
      DEFAULT_DUPLICATE_RADIUS_METERS
    )
  ),
  priorityWeights: {
    severity: parseNumber(
      process.env.PRIORITY_WEIGHT_SEVERITY,
      DEFAULT_PRIORITY_WEIGHTS.severity
    ),
    support: parseNumber(
      process.env.PRIORITY_WEIGHT_SUPPORT,
      DEFAULT_PRIORITY_WEIGHTS.support
    ),
    safety: parseNumber(
      process.env.PRIORITY_WEIGHT_SAFETY,
      DEFAULT_PRIORITY_WEIGHTS.safety
    ),
    vulnerable: parseNumber(
      process.env.PRIORITY_WEIGHT_VULNERABLE,
      DEFAULT_PRIORITY_WEIGHTS.vulnerable
    ),
    time: parseNumber(
      process.env.PRIORITY_WEIGHT_TIME,
      DEFAULT_PRIORITY_WEIGHTS.time
    ),
    evidence: parseNumber(
      process.env.PRIORITY_WEIGHT_EVIDENCE,
      DEFAULT_PRIORITY_WEIGHTS.evidence
    ),
  } satisfies PriorityWeights,
  firebase: {
    projectId,
    clientEmail: (process.env.FIREBASE_CLIENT_EMAIL || '').trim(),
    privateKey: rawPrivateKey,
    storageBucket,
    configured: Boolean(projectId && storageBucket),
  },
  municipalOfficerEmails: new Set(
    (process.env.MUNICIPAL_OFFICER_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  ),
  maxUploadBytes: 8 * 1024 * 1024, // 8 MB
};

export function assertProductionConfig(): void {
  if (config.nodeEnv === 'test') return;
  if (!config.firebase.projectId) {
    throw new Error(
      'Missing FIREBASE_PROJECT_ID (or GOOGLE_CLOUD_PROJECT) environment variable.'
    );
  }
  if (!config.firebase.storageBucket) {
    throw new Error('Missing FIREBASE_STORAGE_BUCKET environment variable.');
  }
  if (!config.geminiApiKey) {
    throw new Error('Missing GEMINI_API_KEY environment variable.');
  }
}
