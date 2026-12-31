import type { Request, Response } from 'express';
import { asc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { courses, departments, students, teachers } from '../../db/schema.ts';
import {
  departmentSchema,
  handleDbError,
  parsePositiveId,
} from '../utils/validation.ts';

export async function listDepartments(req: Request, res: Response): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const whereClause = search
      ? or(
          ilike(departments.name, `%${search}%`),
          ilike(departments.code, `%${search}%`),
          ilike(departments.headName, `%${search}%`),
        )
      : undefined;

    const rows = await db
      .select({
        id: departments.id,
        code: departments.code,
        name: departments.name,
        headName: departments.headName,
        officeLocation: departments.officeLocation,
        phone: departments.phone,
        email: departments.email,
        description: departments.description,
        courseCount: sql<number>`count(distinct ${courses.id})::int`,
        teacherCount: sql<number>`count(distinct ${teachers.id})::int`,
        studentCount: sql<number>`count(distinct ${students.id})::int`,
        createdAt: departments.createdAt,
        updatedAt: departments.updatedAt,
      })
      .from(departments)
      .leftJoin(courses, eq(courses.departmentId, departments.id))
      .leftJoin(teachers, eq(teachers.departmentId, departments.id))
      .leftJoin(students, eq(students.departmentId, departments.id))
      .where(whereClause)
      .groupBy(departments.id)
      .orderBy(asc(departments.name));

    res.json({ data: rows });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to fetch departments.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function getDepartmentById(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid department ID.' });
    return;
  }

  try {
    const [dept] = await db
      .select()
      .from(departments)
      .where(eq(departments.id, id))
      .limit(1);

    if (!dept) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }

    const [deptCourses, deptTeachers, deptStudents] = await Promise.all([
      db
        .select({
          id: courses.id,
          code: courses.code,
          title: courses.title,
          level: courses.level,
          durationLabel: courses.durationLabel,
          credits: courses.credits,
        })
        .from(courses)
        .where(eq(courses.departmentId, id))
        .orderBy(asc(courses.code)),
      db
        .select({
          id: teachers.id,
          employeeId: teachers.employeeId,
          fullName: teachers.fullName,
          email: teachers.email,
          specialization: teachers.specialization,
          status: teachers.status,
        })
        .from(teachers)
        .where(eq(teachers.departmentId, id))
        .orderBy(asc(teachers.fullName)),
      db
        .select({
          id: students.id,
          studentId: students.studentId,
          fullName: students.fullName,
          email: students.email,
          courseTitle: courses.title,
          status: students.status,
        })
        .from(students)
        .innerJoin(courses, eq(students.courseId, courses.id))
        .where(eq(students.departmentId, id))
        .orderBy(asc(students.fullName)),
    ]);

    res.json({
      data: {
        ...dept,
        courses: deptCourses,
        teachers: deptTeachers,
        students: deptStudents,
      },
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to fetch department details.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function createDepartment(req: Request, res: Response): Promise<void> {
  const parsed = departmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid department details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const [created] = await db
      .insert(departments)
      .values({
        code: parsed.data.code,
        name: parsed.data.name,
        headName: parsed.data.headName,
        officeLocation: parsed.data.officeLocation,
        phone: parsed.data.phone,
        email: parsed.data.email,
        description: parsed.data.description,
      })
      .returning();

    res.status(201).json({
      message: 'Department created successfully.',
      data: created,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to create department.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function updateDepartment(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid department ID.' });
    return;
  }

  const parsed = departmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid department details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const [updated] = await db
      .update(departments)
      .set({
        code: parsed.data.code,
        name: parsed.data.name,
        headName: parsed.data.headName,
        officeLocation: parsed.data.officeLocation,
        phone: parsed.data.phone,
        email: parsed.data.email,
        description: parsed.data.description,
        updatedAt: new Date(),
      })
      .where(eq(departments.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }

    res.json({
      message: 'Department updated successfully.',
      data: updated,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to update department.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function deleteDepartment(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid department ID.' });
    return;
  }

  try {
    const [courseCount, teacherCount, studentCount] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(courses)
        .where(eq(courses.departmentId, id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(teachers)
        .where(eq(teachers.departmentId, id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(students)
        .where(eq(students.departmentId, id)),
    ]);

    const c = courseCount[0]?.count ?? 0;
    const t = teacherCount[0]?.count ?? 0;
    const s = studentCount[0]?.count ?? 0;

    if (c > 0 || t > 0 || s > 0) {
      res.status(409).json({
        error: `Cannot delete department with linked records (${c} courses, ${t} teachers, ${s} students). Reassign or remove them first.`,
      });
      return;
    }

    const [deleted] = await db
      .delete(departments)
      .where(eq(departments.id, id))
      .returning({ id: departments.id, name: departments.name });

    if (!deleted) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }

    res.json({
      message: 'Department deleted successfully.',
      data: deleted,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to delete department.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}
