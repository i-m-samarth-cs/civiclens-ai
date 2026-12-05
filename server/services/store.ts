import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  CATEGORY_OPTIONS,
  SAFETY_ACCESSIBILITY_COMMUNITIES,
  STATUS_ORDER,
} from '../../shared/constants.js';
import { encodeGeohash, haversineDistanceMeters } from '../../shared/geo.js';
import { calculateCivicPulsePriority } from '../../shared/priority.js';
import type {
  AIAnalysisResult,
  AffectedCommunity,
  CitizenVerificationVote,
  CivicIssue,
  DashboardStats,
  EvidenceItem,
  IssueCategory,
  IssueStatus,
  NotificationItem,
  PriorityFactors,
  PriorityLevel,
  PublicCivicIssue,
  RepairVerification,
  StatusHistoryEntry,
  SupportedLanguage,
  UserProfile,
} from '../../shared/types.js';
import { config } from '../config.js';
import { getFirestoreDb } from './firebaseAdmin.js';
import { maskDisplayName, sanitizeText } from '../utils/sanitize.js';

interface VoteDoc {
  id: string; // `${issueId}_${uid}`
  issueId: string;
  uid: string;
  preventedDuplicate: boolean;
  createdAt: string;
}

interface FollowDoc {
  id: string; // `${issueId}_${uid}`
  issueId: string;
  uid: string;
  createdAt: string;
}

interface TestDatabase {
  users: Record<string, UserProfile>;
  issues: Record<string, CivicIssue>;
  evidence: Record<string, EvidenceItem>;
  votes: Record<string, VoteDoc>;
  follows: Record<string, FollowDoc>;
  statusHistory: Record<string, StatusHistoryEntry>;
  repairVerifications: Record<string, RepairVerification>;
  verificationVotes: Record<string, CitizenVerificationVote>;
}

function emptyTestDb(): TestDatabase {
  return {
    users: {},
    issues: {},
    evidence: {},
    votes: {},
    follows: {},
    statusHistory: {},
    repairVerifications: {},
    verificationVotes: {},
  };
}

let testLock: Promise<void> = Promise.resolve();
async function withTestLock<T>(fn: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const prev = testLock;
  testLock = next;
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

let testDbPath: string | null = null;
export function setLocalDbPathForTest(filePath: string | null): void {
  if (config.nodeEnv !== 'test') {
    throw new Error('Test DB path override is only allowed in NODE_ENV=test.');
  }
  testDbPath = filePath;
}

function isUsingTestDb(): boolean {
  return config.nodeEnv === 'test' && Boolean(testDbPath);
}

async function readTestDb(): Promise<TestDatabase> {
  if (!testDbPath) return emptyTestDb();
  try {
    const raw = await fs.readFile(testDbPath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<TestDatabase>;
    return {
      users: parsed.users || {},
      issues: parsed.issues || {},
      evidence: parsed.evidence || {},
      votes: parsed.votes || {},
      follows: parsed.follows || {},
      statusHistory: parsed.statusHistory || {},
      repairVerifications: parsed.repairVerifications || {},
      verificationVotes: parsed.verificationVotes || {},
    };
  } catch {
    return emptyTestDb();
  }
}

async function writeTestDb(db: TestDatabase): Promise<void> {
  if (!testDbPath) return;
  await fs.mkdir(path.dirname(testDbPath), { recursive: true });
  await fs.writeFile(testDbPath, JSON.stringify(db, null, 2), 'utf8');
}

function recomputeIssuePriority(issue: CivicIssue): CivicIssue {
  const isResolved = issue.status === 'resolved';
  const priority = calculateCivicPulsePriority({
    factors: issue.priorityFactors,
    supportCount: issue.supportCount,
    createdAt: issue.createdAt,
    isResolved,
    weights: config.priorityWeights,
    existingOverride: issue.priority.isOverridden
      ? {
          isOverridden: true,
          score: issue.priority.score,
          level: issue.priority.level,
          overrideReason: issue.priority.overrideReason,
          overriddenByName: issue.priority.overriddenByName,
          overriddenAt: issue.priority.overriddenAt,
        }
      : undefined,
  });
  return {
    ...issue,
    priority,
  };
}

function toPublicIssue(
  issue: CivicIssue,
  viewerUid: string | null,
  votedSet: Set<string>,
  followedSet: Set<string>,
  extras?: {
    evidence?: EvidenceItem[];
    statusHistory?: StatusHistoryEntry[];
    latestRepairVerification?: RepairVerification | null;
    myVerificationVote?: 'confirm' | 'dispute' | null;
  }
): PublicCivicIssue {
  const { reporterUid, ...rest } = issue;
  return {
    ...rest,
    isMine: Boolean(viewerUid && reporterUid === viewerUid),
    hasSupported: votedSet.has(issue.id),
    isFollowing: followedSet.has(issue.id),
    ...(extras || {}),
  };
}

export async function upsertUserProfile(profile: {
  uid: string;
  displayName: string;
  role: 'citizen' | 'officer';
  preferredLanguage?: SupportedLanguage;
  department?: string;
}): Promise<UserProfile> {
  const now = new Date().toISOString();
  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const ref = db.collection('users').doc(profile.uid);
    const snap = await ref.get();
    const existing = snap.exists ? (snap.data() as UserProfile) : null;
    const merged: UserProfile = {
      uid: profile.uid,
      displayName: sanitizeText(profile.displayName, 60) || 'Community Member',
      role: profile.role,
      preferredLanguage:
        profile.preferredLanguage || existing?.preferredLanguage || 'en',
      ...(profile.department || existing?.department
        ? { department: profile.department || existing?.department }
        : {}),
      createdAt: existing?.createdAt || now,
    };
    await ref.set(merged, { merge: true });
    return merged;
  }

  return withTestLock(async () => {
    const db = await readTestDb();
    const existing = db.users[profile.uid];
    const merged: UserProfile = {
      uid: profile.uid,
      displayName: sanitizeText(profile.displayName, 60) || 'Community Member',
      role: profile.role,
      preferredLanguage:
        profile.preferredLanguage || existing?.preferredLanguage || 'en',
      department: profile.department || existing?.department,
      createdAt: existing?.createdAt || now,
    };
    db.users[profile.uid] = merged;
    await writeTestDb(db);
    return merged;
  });
}

export async function updateUserLanguage(
  uid: string,
  preferredLanguage: SupportedLanguage
): Promise<void> {
  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    await db
      .collection('users')
      .doc(uid)
      .set({ preferredLanguage }, { merge: true });
    return;
  }
  await withTestLock(async () => {
    const db = await readTestDb();
    if (db.users[uid]) {
      db.users[uid].preferredLanguage = preferredLanguage;
      await writeTestDb(db);
    }
  });
}

export interface CreateIssueInput {
  title: string;
  description: string;
  language: SupportedLanguage;
  category: IssueCategory;
  department?: string;
  lat: number;
  lng: number;
  addressLabel: string;
  wardOrArea?: string;
  primaryImageUrl: string;
  reporterUid: string;
  reporterName: string;
  reporterRole: 'citizen' | 'officer';
  aiAnalysis: AIAnalysisResult;
  affectedCommunities: AffectedCommunity[];
  humanImpactSummary: string;
  priorityFactors: PriorityFactors;
  clientSubmissionId?: string;
}

export async function createIssue(
  input: CreateIssueInput
): Promise<PublicCivicIssue> {
  // Idempotency check to prevent accidental double submissions for the same client draft
  if (input.clientSubmissionId) {
    const cleanSubId = sanitizeText(input.clientSubmissionId, 80);
    if (cleanSubId) {
      if (!isUsingTestDb()) {
        const db = getFirestoreDb();
        const existingSnap = await db
          .collection('issues')
          .where('clientSubmissionId', '==', cleanSubId)
          .limit(5)
          .get();
        const matched = existingSnap.docs
          .map((d) => d.data() as CivicIssue)
          .find((i) => i.reporterUid === input.reporterUid);
        if (matched) {
          const loaded = await getIssueById(matched.id, input.reporterUid);
          if (loaded) return loaded;
        }
      } else {
        const db = await readTestDb();
        const existingIssue = Object.values(db.issues).find(
          (i) =>
            i.clientSubmissionId === cleanSubId &&
            i.reporterUid === input.reporterUid
        );
        if (existingIssue) {
          const loaded = await getIssueById(existingIssue.id, input.reporterUid);
          if (loaded) return loaded;
        }
      }
    }
  }

  const id = `iss-${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();
  const categoryMeta =
    CATEGORY_OPTIONS.find((c) => c.value === input.category) ||
    CATEGORY_OPTIONS[CATEGORY_OPTIONS.length - 1];
  const department = sanitizeText(input.department, 80) || categoryMeta.department;

  const baseIssue: CivicIssue = {
    id,
    title: sanitizeText(input.title, 140),
    description: sanitizeText(input.description, 1500),
    language: input.language,
    category: input.category,
    department,
    status: 'reported',
    location: {
      lat: Number(input.lat.toFixed(6)),
      lng: Number(input.lng.toFixed(6)),
      geohash: encodeGeohash(input.lat, input.lng, 7),
      addressLabel: sanitizeText(input.addressLabel, 200) || 'Location pinned',
      ...(sanitizeText(input.wardOrArea, 80)
        ? { wardOrArea: sanitizeText(input.wardOrArea, 80) }
        : {}),
    },
    primaryImageUrl: input.primaryImageUrl,
    reporterUid: input.reporterUid,
    reporterLabel: maskDisplayName(input.reporterName, input.reporterRole),
    aiAnalysis: input.aiAnalysis,
    priorityFactors: input.priorityFactors,
    priority: {
      score: 0,
      level: 'moderate',
      explanation: '',
      breakdown: {
        severityContribution: 0,
        supportContribution: 0,
        safetyContribution: 0,
        vulnerableContribution: 0,
        timeContribution: 0,
        evidenceContribution: 0,
      },
      isOverridden: false,
    },
    affectedCommunities: input.affectedCommunities,
    humanImpactSummary: sanitizeText(input.humanImpactSummary, 500),
    supportCount: 1,
    duplicateReportsPrevented: 0,
    evidenceCount: 1,
    followerCount: 1,
    ...(input.clientSubmissionId
      ? { clientSubmissionId: sanitizeText(input.clientSubmissionId, 80) }
      : {}),
    createdAt: now,
    updatedAt: now,
  };

  const issue = recomputeIssuePriority(baseIssue);

  const initialEvidence: EvidenceItem = {
    id: `ev-${crypto.randomUUID().slice(0, 10)}`,
    issueId: id,
    imageUrl: input.primaryImageUrl,
    type: 'initial',
    caption: 'Initial citizen report photograph',
    uploadedByUid: input.reporterUid,
    uploadedByLabel: maskDisplayName(input.reporterName, input.reporterRole),
    createdAt: now,
  };

  const initialVote: VoteDoc = {
    id: `${id}_${input.reporterUid}`,
    issueId: id,
    uid: input.reporterUid,
    preventedDuplicate: false,
    createdAt: now,
  };

  const initialFollow: FollowDoc = {
    id: `${id}_${input.reporterUid}`,
    issueId: id,
    uid: input.reporterUid,
    createdAt: now,
  };

  const initialHistory: StatusHistoryEntry = {
    id: `hist-${crypto.randomUUID().slice(0, 10)}`,
    issueId: id,
    fromStatus: null,
    toStatus: 'reported',
    changedByUid: input.reporterUid,
    changedByName: maskDisplayName(input.reporterName, input.reporterRole),
    changedByRole: input.reporterRole,
    department,
    reason: 'Initial complaint submitted',
    createdAt: now,
  };

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const batch = db.batch();
    batch.set(db.collection('issues').doc(id), issue);
    batch.set(db.collection('evidence').doc(initialEvidence.id), initialEvidence);
    batch.set(db.collection('votes').doc(initialVote.id), initialVote);
    batch.set(db.collection('follows').doc(initialFollow.id), initialFollow);
    batch.set(
      db.collection('statusHistory').doc(initialHistory.id),
      initialHistory
    );
    await batch.commit();
  } else {
    await withTestLock(async () => {
      const db = await readTestDb();
      db.issues[id] = issue;
      db.evidence[initialEvidence.id] = initialEvidence;
      db.votes[initialVote.id] = initialVote;
      db.follows[initialFollow.id] = initialFollow;
      db.statusHistory[initialHistory.id] = initialHistory;
      await writeTestDb(db);
    });
  }

  return toPublicIssue(
    issue,
    input.reporterUid,
    new Set([id]),
    new Set([id]),
    {
      evidence: [initialEvidence],
      statusHistory: [initialHistory],
      latestRepairVerification: null,
      myVerificationVote: null,
    }
  );
}

async function getUserInteractions(
  viewerUid: string | null
): Promise<{ votedSet: Set<string>; followedSet: Set<string> }> {
  const votedSet = new Set<string>();
  const followedSet = new Set<string>();
  if (!viewerUid) return { votedSet, followedSet };

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const [votesSnap, followsSnap] = await Promise.all([
      db.collection('votes').where('uid', '==', viewerUid).get(),
      db.collection('follows').where('uid', '==', viewerUid).get(),
    ]);
    votesSnap.forEach((doc) => {
      const data = doc.data() as VoteDoc;
      votedSet.add(data.issueId);
    });
    followsSnap.forEach((doc) => {
      const data = doc.data() as FollowDoc;
      followedSet.add(data.issueId);
    });
    return { votedSet, followedSet };
  }

  const db = await readTestDb();
  for (const vote of Object.values(db.votes)) {
    if (vote.uid === viewerUid) votedSet.add(vote.issueId);
  }
  for (const follow of Object.values(db.follows)) {
    if (follow.uid === viewerUid) followedSet.add(follow.issueId);
  }
  return { votedSet, followedSet };
}

export interface ListIssuesFilter {
  category?: IssueCategory | 'all';
  status?: IssueStatus | 'all' | 'active';
  priority?: PriorityLevel | 'all';
  department?: string | 'all';
  safetyOnly?: boolean;
  accessibilityOnly?: boolean;
  urgentOnly?: boolean;
  search?: string;
  mineOnly?: boolean;
  supportedOnly?: boolean;
  followingOnly?: boolean;
  sort?: 'priority' | 'distance' | 'support' | 'recent';
  lat?: number;
  lng?: number;
}

export async function listIssues(
  viewerUid: string | null,
  filter: ListIssuesFilter = {}
): Promise<Array<PublicCivicIssue & { distanceMeters?: number }>> {
  let rawIssues: CivicIssue[] = [];
  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const snap = await db.collection('issues').get();
    rawIssues = snap.docs.map((d) => d.data() as CivicIssue);
  } else {
    const db = await readTestDb();
    rawIssues = Object.values(db.issues);
  }

  const { votedSet, followedSet } = await getUserInteractions(viewerUid);
  const refreshed = rawIssues.map((iss) => recomputeIssuePriority(iss));

  const filtered = refreshed.filter((iss) => {
    if (
      filter.category &&
      filter.category !== 'all' &&
      iss.category !== filter.category
    ) {
      return false;
    }
    if (filter.status === 'active') {
      if (iss.status === 'resolved') return false;
    } else if (filter.status && filter.status !== 'all') {
      if (iss.status !== filter.status) return false;
    }
    if (
      filter.priority &&
      filter.priority !== 'all' &&
      iss.priority.level !== filter.priority
    ) {
      return false;
    }
    if (
      filter.department &&
      filter.department !== 'all' &&
      iss.department !== filter.department
    ) {
      return false;
    }
    if (filter.urgentOnly && !iss.priorityFactors.urgentHazard) {
      return false;
    }
    if (filter.safetyOnly) {
      const hasSafetyCommunity = iss.affectedCommunities.some((c) =>
        SAFETY_ACCESSIBILITY_COMMUNITIES.includes(c)
      );
      const isSafetyCategory =
        iss.category === 'streetlights_lighting' ||
        iss.category === 'footpaths_walkways' ||
        iss.category === 'safety_hazards' ||
        iss.category === 'accessibility_barriers';
      if (
        !hasSafetyCommunity &&
        !isSafetyCategory &&
        iss.priorityFactors.publicSafetyRiskScore < 60
      ) {
        return false;
      }
    }
    if (filter.accessibilityOnly) {
      const hasAccessibility =
        iss.affectedCommunities.includes('persons_with_disabilities') ||
        iss.affectedCommunities.includes('senior_citizens') ||
        iss.category === 'accessibility_barriers' ||
        iss.category === 'footpaths_walkways' ||
        iss.category === 'public_transport';
      if (!hasAccessibility) return false;
    }
    if (filter.mineOnly && (!viewerUid || iss.reporterUid !== viewerUid)) {
      return false;
    }
    if (filter.supportedOnly && !votedSet.has(iss.id)) {
      return false;
    }
    if (filter.followingOnly && !followedSet.has(iss.id)) {
      return false;
    }
    if (filter.search && filter.search.trim().length > 0) {
      const q = filter.search.trim().toLowerCase();
      const haystack = [
        iss.title,
        iss.description,
        iss.location.addressLabel,
        iss.location.wardOrArea || '',
        iss.department,
        iss.humanImpactSummary,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const withDistance = filtered.map((iss) => {
    const pub = toPublicIssue(iss, viewerUid, votedSet, followedSet);
    const distanceMeters =
      typeof filter.lat === 'number' && typeof filter.lng === 'number'
        ? haversineDistanceMeters(
            filter.lat,
            filter.lng,
            iss.location.lat,
            iss.location.lng
          )
        : undefined;
    return {
      ...pub,
      distanceMeters,
    };
  });

  const sortBy = filter.sort || 'priority';
  withDistance.sort((a, b) => {
    if (
      sortBy === 'distance' &&
      a.distanceMeters !== undefined &&
      b.distanceMeters !== undefined
    ) {
      return a.distanceMeters - b.distanceMeters;
    }
    if (sortBy === 'support') {
      return (
        b.supportCount - a.supportCount || b.priority.score - a.priority.score
      );
    }
    if (sortBy === 'recent') {
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }
    return b.priority.score - a.priority.score || b.supportCount - a.supportCount;
  });

  return withDistance;
}

export async function getIssueById(
  issueId: string,
  viewerUid: string | null
): Promise<PublicCivicIssue | null> {
  let issue: CivicIssue | null = null;
  let evidence: EvidenceItem[] = [];
  let statusHistory: StatusHistoryEntry[] = [];
  let verifications: RepairVerification[] = [];
  let myVerificationVote: 'confirm' | 'dispute' | null = null;

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const issueSnap = await db.collection('issues').doc(issueId).get();
    if (!issueSnap.exists) return null;
    issue = issueSnap.data() as CivicIssue;

    const [evSnap, histSnap, verSnap] = await Promise.all([
      db.collection('evidence').where('issueId', '==', issueId).get(),
      db.collection('statusHistory').where('issueId', '==', issueId).get(),
      db.collection('repairVerifications').where('issueId', '==', issueId).get(),
    ]);
    evidence = evSnap.docs.map((d) => d.data() as EvidenceItem);
    statusHistory = histSnap.docs.map((d) => d.data() as StatusHistoryEntry);
    verifications = verSnap.docs.map((d) => d.data() as RepairVerification);

    verifications.sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    const latestVer = verifications[0] || null;
    if (latestVer && viewerUid) {
      const voteSnap = await db
        .collection('verificationVotes')
        .doc(`${latestVer.id}_${viewerUid}`)
        .get();
      if (voteSnap.exists) {
        myVerificationVote = (voteSnap.data() as CitizenVerificationVote).decision;
      }
    }
  } else {
    const db = await readTestDb();
    issue = db.issues[issueId] || null;
    if (!issue) return null;
    evidence = Object.values(db.evidence).filter((e) => e.issueId === issueId);
    statusHistory = Object.values(db.statusHistory).filter(
      (h) => h.issueId === issueId
    );
    verifications = Object.values(db.repairVerifications).filter(
      (v) => v.issueId === issueId
    );
    verifications.sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    const latestVer = verifications[0] || null;
    if (latestVer && viewerUid) {
      const vote = db.verificationVotes[`${latestVer.id}_${viewerUid}`];
      if (vote) myVerificationVote = vote.decision;
    }
  }

  evidence.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  statusHistory.sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
  );
  const latestRepairVerification = verifications[0] || null;

  const { votedSet, followedSet } = await getUserInteractions(viewerUid);
  const refreshed = recomputeIssuePriority(issue);

  return toPublicIssue(refreshed, viewerUid, votedSet, followedSet, {
    evidence,
    statusHistory,
    latestRepairVerification,
    myVerificationVote,
  });
}

export async function findNearbyActiveIssues(
  lat: number,
  lng: number,
  radiusMeters: number,
  viewerUid: string | null,
  includeResolved = false
): Promise<Array<{ issue: PublicCivicIssue; distanceMeters: number }>> {
  let candidates: CivicIssue[] = [];

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const latDelta = Math.max(0.01, radiusMeters / 111000);
    const snap = await db
      .collection('issues')
      .where('location.lat', '>=', lat - latDelta)
      .where('location.lat', '<=', lat + latDelta)
      .get();
    candidates = snap.docs.map((d) => d.data() as CivicIssue);
  } else {
    const db = await readTestDb();
    candidates = Object.values(db.issues);
  }

  const { votedSet, followedSet } = await getUserInteractions(viewerUid);

  const results: Array<{ issue: PublicCivicIssue; distanceMeters: number }> = [];
  for (const iss of candidates) {
    if (!includeResolved && iss.status === 'resolved') continue;
    if (includeResolved && iss.status !== 'resolved') continue;
    const dist = haversineDistanceMeters(
      lat,
      lng,
      iss.location.lat,
      iss.location.lng
    );
    if (dist <= radiusMeters) {
      const refreshed = recomputeIssuePriority(iss);
      results.push({
        issue: toPublicIssue(refreshed, viewerUid, votedSet, followedSet),
        distanceMeters: dist,
      });
    }
  }

  results.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return results;
}

export async function toggleSupportVote(
  issueId: string,
  uid: string,
  options: { action?: 'support' | 'remove'; preventedDuplicate?: boolean } = {}
): Promise<PublicCivicIssue | null> {
  const voteId = `${issueId}_${uid}`;
  const now = new Date().toISOString();

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const issueRef = db.collection('issues').doc(issueId);
    const voteRef = db.collection('votes').doc(voteId);
    const followRef = db.collection('follows').doc(voteId);

    const updatedIssue = await db.runTransaction(async (tx) => {
      const [issueSnap, voteSnap, followSnap] = await Promise.all([
        tx.get(issueRef),
        tx.get(voteRef),
        tx.get(followRef),
      ]);
      if (!issueSnap.exists) return null;
      const issue = issueSnap.data() as CivicIssue;
      const hasVote = voteSnap.exists;

      const wantSupport =
        options.action === 'support'
          ? true
          : options.action === 'remove'
            ? false
            : !hasVote;

      if (wantSupport && !hasVote) {
        const prevented = Boolean(options.preventedDuplicate);
        tx.set(voteRef, {
          id: voteId,
          issueId,
          uid,
          preventedDuplicate: prevented,
          createdAt: now,
        } satisfies VoteDoc);
        issue.supportCount += 1;
        if (prevented) {
          issue.duplicateReportsPrevented += 1;
        }
        if (!followSnap.exists) {
          tx.set(followRef, {
            id: voteId,
            issueId,
            uid,
            createdAt: now,
          } satisfies FollowDoc);
          issue.followerCount += 1;
        }
      } else if (wantSupport && hasVote && options.preventedDuplicate) {
        const prevVote = voteSnap.data() as VoteDoc;
        if (!prevVote.preventedDuplicate) {
          tx.update(voteRef, { preventedDuplicate: true });
          issue.duplicateReportsPrevented += 1;
        }
      } else if (!wantSupport && hasVote) {
        const prevVote = voteSnap.data() as VoteDoc;
        tx.delete(voteRef);
        issue.supportCount = Math.max(0, issue.supportCount - 1);
        if (prevVote.preventedDuplicate) {
          issue.duplicateReportsPrevented = Math.max(
            0,
            issue.duplicateReportsPrevented - 1
          );
        }
      }

      issue.updatedAt = now;
      const recomputed = recomputeIssuePriority(issue);
      tx.set(issueRef, recomputed);
      return recomputed;
    });

    if (!updatedIssue) return null;
    return getIssueById(issueId, uid);
  }

  return withTestLock(async () => {
    const db = await readTestDb();
    const issue = db.issues[issueId];
    if (!issue) return null;

    const existingVote = db.votes[voteId];
    const hasVote = Boolean(existingVote);
    const wantSupport =
      options.action === 'support'
        ? true
        : options.action === 'remove'
          ? false
          : !hasVote;

    if (wantSupport && !hasVote) {
      const prevented = Boolean(options.preventedDuplicate);
      db.votes[voteId] = {
        id: voteId,
        issueId,
        uid,
        preventedDuplicate: prevented,
        createdAt: now,
      };
      issue.supportCount += 1;
      if (prevented) {
        issue.duplicateReportsPrevented += 1;
      }
      if (!db.follows[voteId]) {
        db.follows[voteId] = {
          id: voteId,
          issueId,
          uid,
          createdAt: now,
        };
        issue.followerCount += 1;
      }
    } else if (wantSupport && hasVote && options.preventedDuplicate) {
      if (!existingVote.preventedDuplicate) {
        existingVote.preventedDuplicate = true;
        issue.duplicateReportsPrevented += 1;
      }
    } else if (!wantSupport && hasVote) {
      delete db.votes[voteId];
      issue.supportCount = Math.max(0, issue.supportCount - 1);
      if (existingVote.preventedDuplicate) {
        issue.duplicateReportsPrevented = Math.max(
          0,
          issue.duplicateReportsPrevented - 1
        );
      }
    }

    issue.updatedAt = now;
    db.issues[issueId] = recomputeIssuePriority(issue);
    await writeTestDb(db);
    return getIssueById(issueId, uid);
  });
}

export async function toggleFollowIssue(
  issueId: string,
  uid: string
): Promise<PublicCivicIssue | null> {
  const followId = `${issueId}_${uid}`;
  const now = new Date().toISOString();

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const issueRef = db.collection('issues').doc(issueId);
    const followRef = db.collection('follows').doc(followId);

    const exists = await db.runTransaction(async (tx) => {
      const [issueSnap, followSnap] = await Promise.all([
        tx.get(issueRef),
        tx.get(followRef),
      ]);
      if (!issueSnap.exists) return null;
      const issue = issueSnap.data() as CivicIssue;
      if (followSnap.exists) {
        tx.delete(followRef);
        issue.followerCount = Math.max(0, issue.followerCount - 1);
      } else {
        tx.set(followRef, { id: followId, issueId, uid, createdAt: now });
        issue.followerCount += 1;
      }
      issue.updatedAt = now;
      tx.set(issueRef, issue);
      return true;
    });
    if (!exists) return null;
    return getIssueById(issueId, uid);
  }

  return withTestLock(async () => {
    const db = await readTestDb();
    const issue = db.issues[issueId];
    if (!issue) return null;
    if (db.follows[followId]) {
      delete db.follows[followId];
      issue.followerCount = Math.max(0, issue.followerCount - 1);
    } else {
      db.follows[followId] = { id: followId, issueId, uid, createdAt: now };
      issue.followerCount += 1;
    }
    issue.updatedAt = now;
    await writeTestDb(db);
    return getIssueById(issueId, uid);
  });
}

export async function addCitizenEvidence(
  issueId: string,
  imageUrl: string,
  caption: string,
  user: { uid: string; displayName: string; role: 'citizen' | 'officer' }
): Promise<PublicCivicIssue | null> {
  const now = new Date().toISOString();
  const evidence: EvidenceItem = {
    id: `ev-${crypto.randomUUID().slice(0, 10)}`,
    issueId,
    imageUrl,
    type: 'citizen_supplement',
    caption: sanitizeText(caption, 240) || 'Additional community photograph',
    uploadedByUid: user.uid,
    uploadedByLabel: maskDisplayName(user.displayName, user.role),
    createdAt: now,
  };

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const issueRef = db.collection('issues').doc(issueId);
    const snap = await issueRef.get();
    if (!snap.exists) return null;
    const issue = snap.data() as CivicIssue;
    issue.evidenceCount += 1;
    issue.priorityFactors.evidenceConfidenceScore = Math.min(
      100,
      issue.priorityFactors.evidenceConfidenceScore + 8
    );
    issue.updatedAt = now;
    const recomputed = recomputeIssuePriority(issue);

    const batch = db.batch();
    batch.set(db.collection('evidence').doc(evidence.id), evidence);
    batch.set(issueRef, recomputed);
    await batch.commit();
    return getIssueById(issueId, user.uid);
  }

  return withTestLock(async () => {
    const db = await readTestDb();
    const issue = db.issues[issueId];
    if (!issue) return null;
    db.evidence[evidence.id] = evidence;
    issue.evidenceCount += 1;
    issue.priorityFactors.evidenceConfidenceScore = Math.min(
      100,
      issue.priorityFactors.evidenceConfidenceScore + 8
    );
    issue.updatedAt = now;
    db.issues[issueId] = recomputeIssuePriority(issue);
    await writeTestDb(db);
    return getIssueById(issueId, user.uid);
  });
}

export async function updateIssueByOfficer(
  issueId: string,
  officer: { uid: string; displayName: string },
  updates: {
    status?: IssueStatus;
    department?: string;
    reason?: string;
    priorityOverride?: {
      enabled: boolean;
      level?: PriorityLevel;
      score?: number;
      reason?: string;
    };
  }
): Promise<PublicCivicIssue | null> {
  const now = new Date().toISOString();

  const applyUpdates = (
    issue: CivicIssue
  ): { updated: CivicIssue; hist?: StatusHistoryEntry } => {
    const prevStatus = issue.status;
    let hist: StatusHistoryEntry | undefined;

    if (updates.department) {
      issue.department = sanitizeText(updates.department, 80);
    }

    if (updates.status && updates.status !== prevStatus) {
      issue.status = updates.status;
      if (updates.status === 'resolved') {
        issue.resolvedAt = now;
      } else {
        delete issue.resolvedAt;
      }
      hist = {
        id: `hist-${crypto.randomUUID().slice(0, 10)}`,
        issueId,
        fromStatus: prevStatus,
        toStatus: updates.status,
        changedByUid: officer.uid,
        changedByName: maskDisplayName(officer.displayName, 'officer'),
        changedByRole: 'officer',
        department: issue.department,
        reason:
          sanitizeText(updates.reason, 300) ||
          `Status updated to ${updates.status.replace(/_/g, ' ')}`,
        createdAt: now,
      };
    }

    if (updates.priorityOverride) {
      if (
        updates.priorityOverride.enabled &&
        updates.priorityOverride.level
      ) {
        const levelScores: Record<PriorityLevel, number> = {
          low: 25,
          moderate: 45,
          high: 68,
          critical: 88,
        };
        issue.priority = {
          ...issue.priority,
          isOverridden: true,
          level: updates.priorityOverride.level,
          score:
            typeof updates.priorityOverride.score === 'number'
              ? updates.priorityOverride.score
              : levelScores[updates.priorityOverride.level],
          overrideReason:
            sanitizeText(updates.priorityOverride.reason, 250) ||
            'Officer priority review',
          overriddenByName: maskDisplayName(officer.displayName, 'officer'),
          overriddenAt: now,
        };
      } else if (!updates.priorityOverride.enabled) {
        issue.priority.isOverridden = false;
        delete issue.priority.overrideReason;
        delete issue.priority.overriddenByName;
        delete issue.priority.overriddenAt;
      }
    }

    issue.updatedAt = now;
    return { updated: recomputeIssuePriority(issue), hist };
  };

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const issueRef = db.collection('issues').doc(issueId);
    const snap = await issueRef.get();
    if (!snap.exists) return null;
    const { updated, hist } = applyUpdates(snap.data() as CivicIssue);
    const batch = db.batch();
    batch.set(issueRef, updated);
    if (hist) batch.set(db.collection('statusHistory').doc(hist.id), hist);
    await batch.commit();
    return getIssueById(issueId, officer.uid);
  }

  return withTestLock(async () => {
    const db = await readTestDb();
    const issue = db.issues[issueId];
    if (!issue) return null;
    const { updated, hist } = applyUpdates(issue);
    db.issues[issueId] = updated;
    if (hist) db.statusHistory[hist.id] = hist;
    await writeTestDb(db);
    return getIssueById(issueId, officer.uid);
  });
}

export async function saveRepairVerification(
  issueId: string,
  officer: { uid: string; displayName: string },
  data: {
    beforeImageUrl: string;
    afterImageUrl: string;
    verdict: RepairVerification['verdict'];
    explanation: string;
    uncertaintyNote: string;
    confidence: number;
    source: 'gemini' | 'unavailable';
  }
): Promise<PublicCivicIssue | null> {
  const now = new Date().toISOString();
  const verification: RepairVerification = {
    id: `ver-${crypto.randomUUID().slice(0, 10)}`,
    issueId,
    beforeImageUrl: data.beforeImageUrl,
    afterImageUrl: data.afterImageUrl,
    verdict: data.verdict,
    explanation: sanitizeText(data.explanation, 800),
    uncertaintyNote: sanitizeText(data.uncertaintyNote, 400),
    confidence: Math.min(100, Math.max(0, Math.round(data.confidence))),
    source: data.source,
    uploadedByUid: officer.uid,
    uploadedByName: maskDisplayName(officer.displayName, 'officer'),
    citizenConfirmations: 0,
    citizenDisputes: 0,
    disputeFlagged: false,
    createdAt: now,
    updatedAt: now,
  };

  const afterEvidence: EvidenceItem = {
    id: `ev-${crypto.randomUUID().slice(0, 10)}`,
    issueId,
    imageUrl: data.afterImageUrl,
    type: 'repair_after',
    caption: 'After-repair verification photo submitted by municipal officer',
    uploadedByUid: officer.uid,
    uploadedByLabel: maskDisplayName(officer.displayName, 'officer'),
    createdAt: now,
  };

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const issueRef = db.collection('issues').doc(issueId);
    const snap = await issueRef.get();
    if (!snap.exists) return null;
    const issue = snap.data() as CivicIssue;
    const prevStatus = issue.status;
    issue.status = 'repair_submitted';
    issue.evidenceCount += 1;
    issue.updatedAt = now;

    const hist: StatusHistoryEntry = {
      id: `hist-${crypto.randomUUID().slice(0, 10)}`,
      issueId,
      fromStatus: prevStatus,
      toStatus: 'repair_submitted',
      changedByUid: officer.uid,
      changedByName: maskDisplayName(officer.displayName, 'officer'),
      changedByRole: 'officer',
      department: issue.department,
      reason: `Repair evidence uploaded (verification status: ${data.verdict.replace(/_/g, ' ')})`,
      createdAt: now,
    };

    const batch = db.batch();
    batch.set(
      db.collection('repairVerifications').doc(verification.id),
      verification
    );
    batch.set(db.collection('evidence').doc(afterEvidence.id), afterEvidence);
    batch.set(db.collection('statusHistory').doc(hist.id), hist);
    batch.set(issueRef, recomputeIssuePriority(issue));
    await batch.commit();
    return getIssueById(issueId, officer.uid);
  }

  return withTestLock(async () => {
    const db = await readTestDb();
    const issue = db.issues[issueId];
    if (!issue) return null;
    const prevStatus = issue.status;
    issue.status = 'repair_submitted';
    issue.evidenceCount += 1;
    issue.updatedAt = now;

    const hist: StatusHistoryEntry = {
      id: `hist-${crypto.randomUUID().slice(0, 10)}`,
      issueId,
      fromStatus: prevStatus,
      toStatus: 'repair_submitted',
      changedByUid: officer.uid,
      changedByName: maskDisplayName(officer.displayName, 'officer'),
      changedByRole: 'officer',
      department: issue.department,
      reason: `Repair evidence uploaded (verification status: ${data.verdict.replace(/_/g, ' ')})`,
      createdAt: now,
    };

    db.repairVerifications[verification.id] = verification;
    db.evidence[afterEvidence.id] = afterEvidence;
    db.statusHistory[hist.id] = hist;
    db.issues[issueId] = recomputeIssuePriority(issue);
    await writeTestDb(db);
    return getIssueById(issueId, officer.uid);
  });
}

export async function voteRepairVerification(
  issueId: string,
  verificationId: string,
  uid: string,
  decision: 'confirm' | 'dispute',
  reason?: string
): Promise<PublicCivicIssue | null> {
  const voteId = `${verificationId}_${uid}`;
  const now = new Date().toISOString();
  const cleanReason = sanitizeText(reason, 300);

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const verRef = db.collection('repairVerifications').doc(verificationId);
    const voteRef = db.collection('verificationVotes').doc(voteId);

    const ok = await db.runTransaction(async (tx) => {
      const [verSnap, voteSnap] = await Promise.all([
        tx.get(verRef),
        tx.get(voteRef),
      ]);
      if (!verSnap.exists) return false;
      const ver = verSnap.data() as RepairVerification;
      if (ver.issueId !== issueId) return false;

      const prevVote = voteSnap.exists
        ? (voteSnap.data() as CitizenVerificationVote)
        : null;

      if (prevVote) {
        if (prevVote.decision === 'confirm') {
          ver.citizenConfirmations = Math.max(0, ver.citizenConfirmations - 1);
        } else {
          ver.citizenDisputes = Math.max(0, ver.citizenDisputes - 1);
        }
      }

      if (decision === 'confirm') {
        ver.citizenConfirmations += 1;
      } else {
        ver.citizenDisputes += 1;
        ver.disputeFlagged = true;
        if (cleanReason) ver.lastDisputeReason = cleanReason;
      }
      if (ver.citizenDisputes === 0) {
        ver.disputeFlagged = false;
      }
      ver.updatedAt = now;

      tx.set(voteRef, {
        id: voteId,
        verificationId,
        issueId,
        uid,
        decision,
        ...(cleanReason ? { reason: cleanReason } : {}),
        createdAt: now,
      } satisfies CitizenVerificationVote);
      tx.set(verRef, ver);
      return true;
    });

    if (!ok) return null;
    return getIssueById(issueId, uid);
  }

  return withTestLock(async () => {
    const db = await readTestDb();
    const ver = db.repairVerifications[verificationId];
    if (!ver || ver.issueId !== issueId) return null;

    const prevVote = db.verificationVotes[voteId];
    if (prevVote) {
      if (prevVote.decision === 'confirm') {
        ver.citizenConfirmations = Math.max(0, ver.citizenConfirmations - 1);
      } else {
        ver.citizenDisputes = Math.max(0, ver.citizenDisputes - 1);
      }
    }

    if (decision === 'confirm') {
      ver.citizenConfirmations += 1;
    } else {
      ver.citizenDisputes += 1;
      ver.disputeFlagged = true;
      if (cleanReason) ver.lastDisputeReason = cleanReason;
    }
    if (ver.citizenDisputes === 0) {
      ver.disputeFlagged = false;
    }
    ver.updatedAt = now;

    db.verificationVotes[voteId] = {
      id: voteId,
      verificationId,
      issueId,
      uid,
      decision,
      reason: cleanReason || undefined,
      createdAt: now,
    };
    await writeTestDb(db);
    return getIssueById(issueId, uid);
  });
}

export async function getRawIssueForServer(
  issueId: string
): Promise<{ issue: CivicIssue; latestVerification: RepairVerification | null } | null> {
  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const snap = await db.collection('issues').doc(issueId).get();
    if (!snap.exists) return null;
    const verSnap = await db
      .collection('repairVerifications')
      .where('issueId', '==', issueId)
      .get();
    const vers = verSnap.docs.map((d) => d.data() as RepairVerification);
    vers.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return {
      issue: snap.data() as CivicIssue,
      latestVerification: vers[0] || null,
    };
  }

  const db = await readTestDb();
  const issue = db.issues[issueId];
  if (!issue) return null;
  const vers = Object.values(db.repairVerifications).filter(
    (v) => v.issueId === issueId
  );
  vers.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return {
    issue,
    latestVerification: vers[0] || null,
  };
}

export async function listRepairQueue(): Promise<
  Array<{
    issue: PublicCivicIssue;
    verification: RepairVerification;
  }>
> {
  const issues: Record<string, CivicIssue> = {};
  let verifications: RepairVerification[] = [];

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const [issSnap, verSnap] = await Promise.all([
      db.collection('issues').get(),
      db.collection('repairVerifications').get(),
    ]);
    issSnap.forEach((d) => {
      issues[d.id] = d.data() as CivicIssue;
    });
    verifications = verSnap.docs.map((d) => d.data() as RepairVerification);
  } else {
    const db = await readTestDb();
    Object.assign(issues, db.issues);
    verifications = Object.values(db.repairVerifications);
  }

  const latestByIssue = new Map<string, RepairVerification>();
  verifications.sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
  for (const v of verifications) {
    if (!latestByIssue.has(v.issueId)) {
      latestByIssue.set(v.issueId, v);
    }
  }

  const emptySet = new Set<string>();
  const queue: Array<{
    issue: PublicCivicIssue;
    verification: RepairVerification;
  }> = [];
  for (const [issueId, ver] of latestByIssue.entries()) {
    const raw = issues[issueId];
    if (!raw) continue;
    const pub = toPublicIssue(recomputeIssuePriority(raw), null, emptySet, emptySet);
    queue.push({ issue: pub, verification: ver });
  }

  queue.sort((a, b) => {
    if (a.verification.disputeFlagged !== b.verification.disputeFlagged) {
      return a.verification.disputeFlagged ? -1 : 1;
    }
    if (a.issue.status !== b.issue.status) {
      return a.issue.status === 'repair_submitted' ? -1 : 1;
    }
    return Date.parse(b.verification.createdAt) - Date.parse(a.verification.createdAt);
  });

  return queue;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  let issues: CivicIssue[] = [];
  let verifications: RepairVerification[] = [];

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const [issSnap, verSnap] = await Promise.all([
      db.collection('issues').get(),
      db.collection('repairVerifications').get(),
    ]);
    issues = issSnap.docs.map((d) => d.data() as CivicIssue);
    verifications = verSnap.docs.map((d) => d.data() as RepairVerification);
  } else {
    const db = await readTestDb();
    issues = Object.values(db.issues);
    verifications = Object.values(db.repairVerifications);
  }

  const byStatus: Record<IssueStatus, number> = {
    reported: 0,
    under_review: 0,
    assigned: 0,
    in_progress: 0,
    repair_submitted: 0,
    resolved: 0,
  };
  for (const st of STATUS_ORDER) byStatus[st] = 0;

  const byPriority: Record<PriorityLevel, number> = {
    low: 0,
    moderate: 0,
    high: 0,
    critical: 0,
  };
  const byCategory: Record<string, number> = {};
  const byDepartment: Record<string, number> = {};

  let activeIssues = 0;
  let resolvedIssues = 0;
  let duplicatesPrevented = 0;
  let totalCommunitySupports = 0;
  let inclusiveSafetyIssues = 0;
  let criticalPriorityIssues = 0;

  for (const raw of issues) {
    const iss = recomputeIssuePriority(raw);
    byStatus[iss.status] = (byStatus[iss.status] || 0) + 1;
    byPriority[iss.priority.level] = (byPriority[iss.priority.level] || 0) + 1;
    byCategory[iss.category] = (byCategory[iss.category] || 0) + 1;
    byDepartment[iss.department] = (byDepartment[iss.department] || 0) + 1;

    if (iss.status === 'resolved') {
      resolvedIssues += 1;
    } else {
      activeIssues += 1;
    }
    duplicatesPrevented += iss.duplicateReportsPrevented;
    totalCommunitySupports += iss.supportCount;

    if (
      iss.affectedCommunities.some((c) =>
        SAFETY_ACCESSIBILITY_COMMUNITIES.includes(c)
      )
    ) {
      inclusiveSafetyIssues += 1;
    }
    if (iss.priority.level === 'critical' && iss.status !== 'resolved') {
      criticalPriorityIssues += 1;
    }
  }

  const disputedRepairs = verifications.filter(
    (v) =>
      v.disputeFlagged &&
      issues.some((i) => i.id === v.issueId && i.status !== 'resolved')
  ).length;

  return {
    totalIssues: issues.length,
    activeIssues,
    resolvedIssues,
    disputedRepairs,
    duplicatesPrevented,
    totalCommunitySupports,
    inclusiveSafetyIssues,
    criticalPriorityIssues,
    byCategory,
    byStatus,
    byPriority,
    byDepartment,
  };
}

export async function listUserNotifications(
  uid: string
): Promise<NotificationItem[]> {
  const { followedSet } = await getUserInteractions(uid);
  const relevantIds = new Set<string>(followedSet);

  const issuesMap = new Map<string, CivicIssue>();
  let historyItems: StatusHistoryEntry[] = [];

  if (!isUsingTestDb()) {
    const db = getFirestoreDb();
    const [mineSnap, histSnap] = await Promise.all([
      db.collection('issues').where('reporterUid', '==', uid).get(),
      db.collection('statusHistory').get(),
    ]);
    mineSnap.forEach((d) => {
      const iss = d.data() as CivicIssue;
      relevantIds.add(iss.id);
      issuesMap.set(iss.id, iss);
    });
    if (relevantIds.size > 0) {
      const allIssSnap = await db.collection('issues').get();
      allIssSnap.forEach((d) => {
        const iss = d.data() as CivicIssue;
        if (relevantIds.has(iss.id)) issuesMap.set(iss.id, iss);
      });
    }
    historyItems = histSnap.docs.map((d) => d.data() as StatusHistoryEntry);
  } else {
    const db = await readTestDb();
    for (const iss of Object.values(db.issues)) {
      if (iss.reporterUid === uid || relevantIds.has(iss.id)) {
        relevantIds.add(iss.id);
        issuesMap.set(iss.id, iss);
      }
    }
    historyItems = Object.values(db.statusHistory);
  }

  return historyItems
    .filter((h) => relevantIds.has(h.issueId) && h.fromStatus !== null)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 25)
    .map((h) => ({
      id: h.id,
      issueId: h.issueId,
      issueTitle: issuesMap.get(h.issueId)?.title || 'Civic Complaint',
      toStatus: h.toStatus,
      reason: h.reason,
      actorName: h.changedByName,
      createdAt: h.createdAt,
    }));
}
