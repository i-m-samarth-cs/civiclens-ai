import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.js';
import {
  setTestTokenVerifier,
  type AuthenticatedUser,
} from '../server/middleware/auth.js';
import { setTestStorageDir } from '../server/services/storage.js';
import { setLocalDbPathForTest } from '../server/services/store.js';

function createValidTestPng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0);
  ihdr.writeUInt32BE(2, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const raw = Buffer.from([
    0, 200, 50, 50, 200, 50, 50, 0, 50, 50, 200, 50, 50, 200,
  ]);
  const idat = zlib.deflateSync(raw);

  function crc32(b: Buffer): number {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) {
      c ^= b[i];
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  function chunk(t: string, d: Buffer): Buffer {
    const tb = Buffer.from(t, 'ascii');
    const lb = Buffer.alloc(4);
    lb.writeUInt32BE(d.length, 0);
    const cb = Buffer.alloc(4);
    cb.writeUInt32BE(crc32(Buffer.concat([tb, d])), 0);
    return Buffer.concat([lb, tb, d, cb]);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const TEST_USERS: Record<string, AuthenticatedUser> = {
  'token-citizen-a': {
    uid: 'uid-citizen-a',
    displayName: 'Aarav Kulkarni',
    email: 'aarav@example.com',
    role: 'citizen',
    preferredLanguage: 'en',
  },
  'token-citizen-b': {
    uid: 'uid-citizen-b',
    displayName: 'Meera Deshmukh',
    email: 'meera@example.com',
    role: 'citizen',
    preferredLanguage: 'en',
  },
  'token-officer-1': {
    uid: 'uid-officer-1',
    displayName: 'Rajesh Joshi',
    email: 'officer@example.com',
    role: 'officer',
    preferredLanguage: 'en',
    department: 'Footpaths & Pedestrian Safety',
  },
};

describe('CivicLens End-to-End Civic & Municipal Workflow', () => {
  const app = createApp();
  let tmpDir = '';
  const citizenAToken = 'token-citizen-a';
  const citizenBToken = 'token-citizen-b';
  const officerToken = 'token-officer-1';
  let createdIssueId = '';
  let verificationId = '';

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'civiclens-test-'));
    setLocalDbPathForTest(path.join(tmpDir, 'test-db.json'));
    setTestStorageDir(path.join(tmpDir, 'uploads'));
    setTestTokenVerifier(async (token) => TEST_USERS[token] ?? null);
  });

  afterAll(async () => {
    setTestTokenVerifier(null);
    setTestStorageDir(null);
    setLocalDbPathForTest(null);
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('exposes /api/health and rejects unauthenticated protected requests', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');

    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);
  });

  it('verifies Firebase-authenticated citizen and officer profiles', async () => {
    const resA = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${citizenAToken}`);
    expect(resA.status).toBe(200);
    expect(resA.body.user.role).toBe('citizen');

    const resO = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${officerToken}`);
    expect(resO.status).toBe(200);
    expect(resO.body.user.role).toBe('officer');
  });

  it('stores uploaded evidence photo and creates damaged footpath issue (Citizen A)', async () => {
    const pngBuf = createValidTestPng();

    const analyzeRes = await request(app)
      .post('/api/ai/analyze-issue')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .field('language', 'en')
      .field('note', 'Broken footpath slab hazard for senior citizens')
      .attach('image', pngBuf, 'footpath.png');

    expect(analyzeRes.status).toBe(200);
    expect(analyzeRes.body.imageUrl).toMatch(/^\/api\/uploads\/.+\.png$/);

    const createPayload = {
      clientSubmissionId: 'sub-idempotent-123',
      title: 'Damaged footpath near Metro Gate',
      description:
        'Uneven broken concrete slabs creating a fall hazard for senior citizens and wheelchair users.',
      category: 'footpaths_walkways',
      lat: 18.523,
      lng: 73.8415,
      addressLabel: 'FC Road Gate 2, Pune',
      imageUrl: analyzeRes.body.imageUrl,
      affectedCommunities: ['senior_citizens', 'persons_with_disabilities'],
      humanImpactSummary:
        'Fall hazard for senior citizens and wheelchair barrier.',
      severityScore: 84,
      publicSafetyRiskScore: 88,
      vulnerableImpactScore: 90,
      urgentHazard: true,
    };

    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .send(createPayload);

    expect(createRes.status).toBe(201);
    createdIssueId = createRes.body.issue.id;
    expect(createRes.body.issue.supportCount).toBe(1);
    expect(createRes.body.issue.priority.level).toBe('critical');
    expect(createRes.body.issue.reporterUid).toBeUndefined();

    // Idempotent duplicate submission with same clientSubmissionId returns the exact same issue
    const doublePostRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .send(createPayload);
    expect(doublePostRes.status).toBe(201);
    expect(doublePostRes.body.issue.id).toBe(createdIssueId);
  });

  it('detects duplicate within 100m and allows Citizen B to support once & attach evidence', async () => {
    const dupRes = await request(app)
      .post('/api/issues/check-duplicates')
      .set('Authorization', `Bearer ${citizenBToken}`)
      .send({
        lat: 18.52315,
        lng: 73.8416,
        category: 'footpaths_walkways',
        title: 'Broken footpath near Metro Gate',
      });

    expect(dupRes.status).toBe(200);
    expect(dupRes.body.candidates.length).toBeGreaterThanOrEqual(1);
    expect(dupRes.body.candidates[0].issue.id).toBe(createdIssueId);

    const sup1 = await request(app)
      .post(`/api/issues/${createdIssueId}/support`)
      .set('Authorization', `Bearer ${citizenBToken}`)
      .send({ action: 'support', preventedDuplicate: true });
    expect(sup1.status).toBe(200);
    expect(sup1.body.issue.supportCount).toBe(2);
    expect(sup1.body.issue.duplicateReportsPrevented).toBe(1);

    // Unique vote enforcement
    const sup2 = await request(app)
      .post(`/api/issues/${createdIssueId}/support`)
      .set('Authorization', `Bearer ${citizenBToken}`)
      .send({ action: 'support', preventedDuplicate: true });
    expect(sup2.status).toBe(200);
    expect(sup2.body.issue.supportCount).toBe(2);

    const evRes = await request(app)
      .post(`/api/issues/${createdIssueId}/evidence`)
      .set('Authorization', `Bearer ${citizenBToken}`)
      .field('caption', 'Side angle of broken slab')
      .attach('image', createValidTestPng(), 'angle2.png');
    expect(evRes.status).toBe(200);
    expect(evRes.body.issue.evidenceCount).toBe(2);
  });

  it('enforces officer role authorization and supports repair verification + citizen dispute', async () => {
    const forbidden = await request(app)
      .patch(`/api/municipal/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${citizenBToken}`)
      .send({ status: 'in_progress' });
    expect(forbidden.status).toBe(403);

    const assignRes = await request(app)
      .patch(`/api/municipal/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        status: 'in_progress',
        department: 'Footpaths & Pedestrian Safety',
        reason: 'Crew dispatched for slab replacement',
      });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.issue.status).toBe('in_progress');

    const verifyRes = await request(app)
      .post(`/api/municipal/issues/${createdIssueId}/verify-repair`)
      .set('Authorization', `Bearer ${officerToken}`)
      .attach('image', createValidTestPng(), 'repaired.png');
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.issue.status).toBe('repair_submitted');
    expect(verifyRes.body.issue.latestRepairVerification).toBeDefined();
    verificationId = verifyRes.body.issue.latestRepairVerification.id;

    const badDispute = await request(app)
      .post(`/api/issues/${createdIssueId}/verification-vote`)
      .set('Authorization', `Bearer ${citizenAToken}`)
      .send({ verificationId, decision: 'dispute', reason: 'no' });
    expect(badDispute.status).toBe(400);

    const disputeRes = await request(app)
      .post(`/api/issues/${createdIssueId}/verification-vote`)
      .set('Authorization', `Bearer ${citizenAToken}`)
      .send({
        verificationId,
        decision: 'dispute',
        reason: 'Side edge slab is still loose and wobbles',
      });
    expect(disputeRes.status).toBe(200);
    expect(disputeRes.body.issue.latestRepairVerification.disputeFlagged).toBe(
      true
    );

    const badReopen = await request(app)
      .patch(`/api/municipal/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'under_review' });
    expect(badReopen.status).toBe(400);

    const reopenRes = await request(app)
      .patch(`/api/municipal/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        status: 'under_review',
        reason: 'Reopened following citizen dispute about loose side slab',
      });
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.issue.status).toBe('under_review');
  });
});
