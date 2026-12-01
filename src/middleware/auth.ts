import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateProfile } from '../db/users.ts';

export interface AuthenticatedProfile {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  role: string;
  createdAt: Date;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  profile?: AuthenticatedProfile;
}

async function resolveBearerToken(req: AuthRequest): Promise<boolean> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return false;

  const decodedToken = await adminAuth.verifyIdToken(token);
  req.user = decodedToken;

  const profile = await getOrCreateProfile({
    uid: decodedToken.uid,
    email: decodedToken.email || `${decodedToken.uid}@users.zanfest.local`,
    displayName: decodedToken.name || null,
    avatarUrl: decodedToken.picture || null,
  });
  req.profile = profile;
  return true;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const ok = await resolveBearerToken(req);
    if (!ok || !req.profile) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  try {
    await resolveBearerToken(req);
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const ok = await resolveBearerToken(req);
    if (!ok || !req.profile) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (req.profile.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator privileges required.' });
    }
    next();
  } catch (error) {
    console.error('Admin verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};
