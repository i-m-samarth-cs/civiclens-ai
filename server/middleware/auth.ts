import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import type { SupportedLanguage, UserRole } from '../../shared/types.js';
import { getFirebaseAdmin } from '../services/firebaseAdmin.js';
import { sanitizeText } from '../utils/sanitize.js';

export interface AuthenticatedUser {
  uid: string;
  displayName: string;
  email?: string;
  role: UserRole;
  preferredLanguage: SupportedLanguage;
  department?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser | null;
    }
  }
}

type TokenVerifier = (token: string) => Promise<AuthenticatedUser | null>;
let testTokenVerifier: TokenVerifier | null = null;

/**
 * Allows automated unit/integration tests (NODE_ENV=test only) to inject a
 * deterministic Firebase ID token verifier without exposing any runtime dev-login endpoint.
 */
export function setTestTokenVerifier(verifier: TokenVerifier | null): void {
  if (config.nodeEnv !== 'test') {
    throw new Error('Test token verifier is only allowed in NODE_ENV=test.');
  }
  testTokenVerifier = verifier;
}

async function resolveUserFromToken(
  token: string
): Promise<AuthenticatedUser | null> {
  if (config.nodeEnv === 'test' && testTokenVerifier) {
    return testTokenVerifier(token);
  }

  const fbAdmin = getFirebaseAdmin();
  try {
    const decoded = await fbAdmin.auth().verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    const isOfficerClaim = decoded.role === 'officer';
    const isVerifiedAllowlistedOfficer =
      decoded.email_verified === true &&
      email.length > 0 &&
      config.municipalOfficerEmails.has(email);

    const role: UserRole =
      isOfficerClaim || isVerifiedAllowlistedOfficer ? 'officer' : 'citizen';

    return {
      uid: decoded.uid,
      displayName:
        sanitizeText(decoded.name || email.split('@')[0], 60) || 'Citizen',
      email: decoded.email,
      role,
      preferredLanguage: 'en',
      department:
        typeof decoded.department === 'string'
          ? sanitizeText(decoded.department, 80)
          : undefined,
    };
  } catch {
    return null;
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  req.user = token ? await resolveUserFromToken(token) : null;
  next();
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const user = token ? await resolveUserFromToken(token) : null;
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
    return;
  }
  req.user = user;
  next();
}

export function requireOfficer(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'officer') {
    res.status(403).json({
      error: 'Municipal officer authorization required for this action.',
    });
    return;
  }
  next();
}
