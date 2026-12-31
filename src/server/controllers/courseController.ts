import type { Request, Response } from 'express';
import { and, asc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { courses, departments, students, teachers } from '../../db/schema.ts';
import {
  courseSchema,
  handleDbError,
  parsePositiveId,
} from '../utils/validation.ts';

export async function listCourses(req: Request, res: Response): Promise<void> {
  try {
    const conditions: SQL[] = [];
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const pattern = `%${search}%`;
      const cond = or(
        ilike(courses.title, pattern),
        ilike(courses.code, pattern),
        ilike(courses.description, pattern),
      );
      if (cond) conditions.push(cond);
    }

    const departmentId =
      typeof req.query.departmentId === 'string' ? Number(req.query.departmentId) : NaN;
    if (Number.isInteger(departmentId) && departmentId > 0) {
      conditions.push(eq(courses.departmentId, departmentId));
    }

    const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
    if (['Undergraduate', 'Postgraduate', 'Diploma', 'Certificate'].includes(level)) {
      conditions.push(eq(courses.level, level));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select({
        id: courses.id,
        code: courses.code,
        title: courses.title,
        departmentId: courses.departmentId,
        departmentName: departments.name,
        departmentCode: departments.code,
        durationMonths: courses.durationMonths,
        durationLabel: courses.durationLabel,
        credits: courses.credits,
        level: courses.level,
        description: courses.description,
        studentCount: sql<number>`count(distinct ${students.id})::int`,
        teacherCount: sql<number>`count(distinct ${teachers.id})::int`,
        createdAt: courses.createdAt,
        updatedAt: courses.updatedAt,
      })
      .from(courses)
      .innerJoin(departments, eq(courses.departmentId, departments.id))
      .leftJoin(students, eq(students.courseId, courses.id))
      .leftJoin(teachers, eq(teachers.courseId, courses.id))
      .where(whereClause)
      .groupBy(courses.id, departments.name, departments.code)
      .orderBy(asc(courses.code));

    res.json({ data: rows });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to fetch courses.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function createCourse(req: Request, res: Response): Promise<void> {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid course details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const [created] = await db
      .insert(courses)
      .values({
        code: parsed.data.code,
        title: parsed.data.title,
        departmentId: parsed.data.departmentId,
        durationMonths: parsed.data.durationMonths,
        durationLabel: parsed.data.durationLabel,
        credits: parsed.data.credits,
        level: parsed.data.level,
        description: parsed.data.description,
      })
      .returning();

    res.status(201).json({
      message: 'Course created successfully.',
      data: created,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to create course.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function updateCourse(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid course ID.' });
    return;
  }

  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid course details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const [updated] = await db
      .update(courses)
      .set({
        code: parsed.data.code,
        title: parsed.data.title,
        departmentId: parsed.data.departmentId,
        durationMonths: parsed.data.durationMonths,
        durationLabel: parsed.data.durationLabel,
        credits: parsed.data.credits,
        level: parsed.data.level,
        description: parsed.data.description,
        updatedAt: new Date(),
      })
      .where(eq(courses.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    res.json({
      message: 'Course updated successfully.',
      data: updated,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to update course.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function deleteCourse(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid course ID.' });
    return;
  }

  try {
    const [enrolled] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(students)
      .where(eq(students.courseId, id));

    if ((enrolled?.count ?? 0) > 0) {
      res.status(409).json({
        error: `Cannot delete this course while ${enrolled.count} student(s) are enrolled in it. Reassign or remove those students first.`,
      });
      return;
    }

    const [deleted] = await db
      .delete(courses)
      .where(eq(courses.id, id))
      .returning({ id: courses.id, title: courses.title });

    if (!deleted) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    res.json({
      message: 'Course deleted successfully.',
      data: deleted,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to delete course.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}
