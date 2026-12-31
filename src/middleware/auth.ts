import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { admins, type AdminRecord } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminRecord?: AdminRecord;
}

/**
 * Synchronizes a verified Firebase user with the PostgreSQL admins table.
 * - Links pre-registered invited admins by email
 * - Grants super_admin to the very first user
 * - Blocks accounts explicitly marked as disabled
 */
async function syncAdminRecord(decoded: DecodedIdToken): Promise<AdminRecord> {
  const email = (decoded.email ?? '').trim().toLowerCase();
  const uid = decoded.uid;
  const fullName = decoded.name?.trim() || email.split('@')[0] || 'Administrator';

  if (!email) {
    throw new Error('ACCOUNT_MISSING_EMAIL');
  }

  // Check if admin exists by Firebase UID
  const byUid = await db
    .select()
    .from(admins)
    .where(eq(admins.uid, uid))
    .limit(1);

  if (byUid[0]) {
    if (byUid[0].status === 'disabled') {
      throw new Error('ACCOUNT_DISABLED');
    }
    const [updated] = await db
      .update(admins)
      .set({
        email,
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(admins.id, byUid[0].id))
      .returning();
    return updated;
  }

  // Check if invited / pre-registered by email
  const byEmail = await db
    .select()
    .from(admins)
    .where(eq(admins.email, email))
    .limit(1);

  if (byEmail[0]) {
    if (byEmail[0].status === 'disabled') {
      throw new Error('ACCOUNT_DISABLED');
    }
    const [linked] = await db
      .update(admins)
      .set({
        uid,
        fullName: byEmail[0].fullName || fullName,
        status: 'active',
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(admins.id, byEmail[0].id))
      .returning();
    return linked;
  }

  // Count existing admins to assign super_admin to the very first sign-in
  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(admins);
  const totalAdmins = countResult[0]?.count ?? 0;
  const role = totalAdmins === 0 ? 'super_admin' : 'admin';

  const [created] = await db
    .insert(admins)
    .values({
      uid,
      email,
      fullName,
      role,
      status: 'active',
      lastLoginAt: new Date(),
    })
    .onConflictDoUpdate({
      target: admins.email,
      set: {
        uid,
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      },
    })
    .returning();

  return created;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }

  try {
    const adminRecord = await syncAdminRecord(decoded);
    req.user = decoded;
    req.adminRecord = adminRecord;
    next();
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'ACCOUNT_DISABLED') {
      res.status(403).json({
        error: 'This administrator account has been disabled. Contact a super administrator.',
      });
      return;
    }
    if (error instanceof Error && error.message === 'ACCOUNT_MISSING_EMAIL') {
      res.status(400).json({
        error: 'Your sign-in account must provide a verified email address.',
      });
      return;
    }
    console.error('Admin sync database error:', error);
    res.status(500).json({ error: 'Unable to verify administrator account. Please try again.' });
  }
};

export const requireRole = (allowedRoles: Array<'super_admin' | 'admin' | 'registrar'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const role = req.adminRecord?.role as 'super_admin' | 'admin' | 'registrar' | undefined;
    if (!role || !allowedRoles.includes(role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
};
