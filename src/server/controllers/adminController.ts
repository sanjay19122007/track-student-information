import type { Response } from 'express';
import bcrypt from 'bcryptjs';
import { asc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { admins } from '../../db/schema.ts';
import type { AuthRequest } from '../../middleware/auth.ts';
import {
  createAdminSchema,
  handleDbError,
  parsePositiveId,
  updateAdminSchema,
} from '../utils/validation.ts';

function sanitizeAdmin(row: typeof admins.$inferSelect) {
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    role: row.role,
    status: row.status,
    linked: Boolean(row.uid),
    hasPasswordHash: Boolean(row.passwordHash),
    lastLoginAt: row.lastLoginAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getCurrentAdmin(req: AuthRequest, res: Response): Promise<void> {
  if (!req.adminRecord) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }
  res.json({ data: sanitizeAdmin(req.adminRecord) });
}

export async function listAdmins(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const rows = await db
      .select()
      .from(admins)
      .orderBy(asc(admins.createdAt));

    res.json({ data: rows.map(sanitizeAdmin) });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to load administrator accounts.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function createAdmin(req: AuthRequest, res: Response): Promise<void> {
  const parsed = createAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid administrator details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    let passwordHash: string | null = null;
    if (parsed.data.password) {
      passwordHash = await bcrypt.hash(parsed.data.password, 10);
    }

    const [created] = await db
      .insert(admins)
      .values({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        role: parsed.data.role,
        status: 'invited',
        passwordHash,
      })
      .returning();

    res.status(201).json({
      message: 'Authorized administrator account registered.',
      data: sanitizeAdmin(created),
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to register administrator account.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function updateAdmin(req: AuthRequest, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid administrator ID.' });
    return;
  }

  const parsed = updateAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid update payload.',
    });
    return;
  }

  if (req.adminRecord?.id === id && parsed.data.status === 'disabled') {
    res.status(400).json({ error: 'You cannot disable your own active account.' });
    return;
  }

  try {
    const updateValues: Partial<typeof admins.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.data.fullName !== undefined) updateValues.fullName = parsed.data.fullName;
    if (parsed.data.role !== undefined) updateValues.role = parsed.data.role;
    if (parsed.data.status !== undefined) updateValues.status = parsed.data.status;

    const [updated] = await db
      .update(admins)
      .set(updateValues)
      .where(eq(admins.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Administrator account not found.' });
      return;
    }

    res.json({
      message: 'Administrator account updated.',
      data: sanitizeAdmin(updated),
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to update administrator account.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function deleteAdmin(req: AuthRequest, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid administrator ID.' });
    return;
  }

  if (req.adminRecord?.id === id) {
    res.status(400).json({ error: 'You cannot remove your own active account.' });
    return;
  }

  try {
    const [target] = await db
      .select()
      .from(admins)
      .where(eq(admins.id, id))
      .limit(1);

    if (!target) {
      res.status(404).json({ error: 'Administrator account not found.' });
      return;
    }

    if (target.role === 'super_admin') {
      const [superCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(admins)
        .where(eq(admins.role, 'super_admin'));
      if ((superCount?.count ?? 0) <= 1) {
        res.status(400).json({
          error: 'At least one super administrator account must remain active.',
        });
        return;
      }
    }

    await db.delete(admins).where(eq(admins.id, id));
    res.json({ message: 'Administrator account removed.' });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to remove administrator account.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}
