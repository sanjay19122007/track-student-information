import type { Request, Response } from 'express';
import { and, asc, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { courses, departments, teachers } from '../../db/schema.ts';
import {
  handleDbError,
  parsePositiveId,
  teacherSchema,
} from '../utils/validation.ts';

export async function listTeachers(req: Request, res: Response): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const pattern = `%${search}%`;
      const cond = or(
        ilike(teachers.fullName, pattern),
        ilike(teachers.employeeId, pattern),
        ilike(teachers.email, pattern),
        ilike(teachers.specialization, pattern),
      );
      if (cond) conditions.push(cond);
    }

    const departmentId =
      typeof req.query.departmentId === 'string' ? Number(req.query.departmentId) : NaN;
    if (Number.isInteger(departmentId) && departmentId > 0) {
      conditions.push(eq(teachers.departmentId, departmentId));
    }

    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    if (['active', 'on_leave', 'inactive'].includes(status)) {
      conditions.push(eq(teachers.status, status));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalRow, rows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(teachers)
        .where(whereClause),
      db
        .select({
          id: teachers.id,
          employeeId: teachers.employeeId,
          fullName: teachers.fullName,
          email: teachers.email,
          phone: teachers.phone,
          gender: teachers.gender,
          qualification: teachers.qualification,
          specialization: teachers.specialization,
          departmentId: teachers.departmentId,
          departmentName: departments.name,
          departmentCode: departments.code,
          courseId: teachers.courseId,
          courseTitle: courses.title,
          courseCode: courses.code,
          hireDate: teachers.hireDate,
          status: teachers.status,
          avatarUrl: teachers.avatarUrl,
          createdAt: teachers.createdAt,
          updatedAt: teachers.updatedAt,
        })
        .from(teachers)
        .innerJoin(departments, eq(teachers.departmentId, departments.id))
        .leftJoin(courses, eq(teachers.courseId, courses.id))
        .where(whereClause)
        .orderBy(asc(teachers.fullName), desc(teachers.id))
        .limit(limit)
        .offset(offset),
    ]);

    const total = totalRow[0]?.count ?? 0;

    res.json({
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to fetch faculty records.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function createTeacher(req: Request, res: Response): Promise<void> {
  const parsed = teacherSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid teacher details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    if (parsed.data.courseId) {
      const [courseRow] = await db
        .select({ id: courses.id, departmentId: courses.departmentId })
        .from(courses)
        .where(eq(courses.id, parsed.data.courseId))
        .limit(1);
      if (!courseRow || courseRow.departmentId !== parsed.data.departmentId) {
        res.status(400).json({
          error: 'Assigned course must belong to the selected department.',
        });
        return;
      }
    }

    const [created] = await db
      .insert(teachers)
      .values({
        employeeId: parsed.data.employeeId,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        gender: parsed.data.gender,
        qualification: parsed.data.qualification,
        specialization: parsed.data.specialization,
        departmentId: parsed.data.departmentId,
        courseId: parsed.data.courseId,
        hireDate: parsed.data.hireDate,
        status: parsed.data.status,
        avatarUrl: parsed.data.avatarUrl,
      })
      .returning();

    res.status(201).json({
      message: 'Faculty member added successfully.',
      data: created,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to create faculty record.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function updateTeacher(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid faculty record ID.' });
    return;
  }

  const parsed = teacherSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid teacher details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    if (parsed.data.courseId) {
      const [courseRow] = await db
        .select({ id: courses.id, departmentId: courses.departmentId })
        .from(courses)
        .where(eq(courses.id, parsed.data.courseId))
        .limit(1);
      if (!courseRow || courseRow.departmentId !== parsed.data.departmentId) {
        res.status(400).json({
          error: 'Assigned course must belong to the selected department.',
        });
        return;
      }
    }

    const [updated] = await db
      .update(teachers)
      .set({
        employeeId: parsed.data.employeeId,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        gender: parsed.data.gender,
        qualification: parsed.data.qualification,
        specialization: parsed.data.specialization,
        departmentId: parsed.data.departmentId,
        courseId: parsed.data.courseId,
        hireDate: parsed.data.hireDate,
        status: parsed.data.status,
        avatarUrl: parsed.data.avatarUrl,
        updatedAt: new Date(),
      })
      .where(eq(teachers.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Faculty record not found.' });
      return;
    }

    res.json({
      message: 'Faculty record updated successfully.',
      data: updated,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to update faculty record.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function deleteTeacher(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid faculty record ID.' });
    return;
  }

  try {
    const [deleted] = await db
      .delete(teachers)
      .where(eq(teachers.id, id))
      .returning({ id: teachers.id, fullName: teachers.fullName });

    if (!deleted) {
      res.status(404).json({ error: 'Faculty record not found.' });
      return;
    }

    res.json({
      message: 'Faculty record deleted successfully.',
      data: deleted,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to delete faculty record.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}
