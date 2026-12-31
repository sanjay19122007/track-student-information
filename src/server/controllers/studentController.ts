import type { Request, Response } from 'express';
import { and, asc, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { courses, departments, students } from '../../db/schema.ts';
import {
  handleDbError,
  parsePositiveId,
  studentSchema,
} from '../utils/validation.ts';

function buildStudentFilters(query: Request['query']): SQL | undefined {
  const conditions: SQL[] = [];

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    const pattern = `%${search}%`;
    const searchCond = or(
      ilike(students.fullName, pattern),
      ilike(students.studentId, pattern),
      ilike(students.email, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  const departmentId =
    typeof query.departmentId === 'string' ? Number(query.departmentId) : NaN;
  if (Number.isInteger(departmentId) && departmentId > 0) {
    conditions.push(eq(students.departmentId, departmentId));
  }

  const courseId =
    typeof query.courseId === 'string' ? Number(query.courseId) : NaN;
  if (Number.isInteger(courseId) && courseId > 0) {
    conditions.push(eq(students.courseId, courseId));
  }

  const status = typeof query.status === 'string' ? query.status.trim() : '';
  if (['active', 'graduated', 'on_leave', 'suspended'].includes(status)) {
    conditions.push(eq(students.status, status));
  }

  const gender = typeof query.gender === 'string' ? query.gender.trim() : '';
  if (['Male', 'Female', 'Other'].includes(gender)) {
    conditions.push(eq(students.gender, gender));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function listStudents(req: Request, res: Response): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'admissionDate';
    const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';

    const sortColumnMap = {
      studentId: students.studentId,
      fullName: students.fullName,
      email: students.email,
      admissionDate: students.admissionDate,
      status: students.status,
      department: departments.name,
      course: courses.title,
    } as const;

    const sortColumn =
      sortColumnMap[sortBy as keyof typeof sortColumnMap] ?? students.admissionDate;
    const orderClause = sortDir === 'asc' ? asc(sortColumn) : desc(sortColumn);

    const whereClause = buildStudentFilters(req.query);

    const [totalRow, rows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(students)
        .where(whereClause),
      db
        .select({
          id: students.id,
          studentId: students.studentId,
          fullName: students.fullName,
          email: students.email,
          phone: students.phone,
          gender: students.gender,
          dateOfBirth: students.dateOfBirth,
          address: students.address,
          departmentId: students.departmentId,
          departmentName: departments.name,
          departmentCode: departments.code,
          courseId: students.courseId,
          courseTitle: courses.title,
          courseCode: courses.code,
          admissionDate: students.admissionDate,
          status: students.status,
          guardianName: students.guardianName,
          guardianPhone: students.guardianPhone,
          avatarUrl: students.avatarUrl,
          createdAt: students.createdAt,
          updatedAt: students.updatedAt,
        })
        .from(students)
        .innerJoin(departments, eq(students.departmentId, departments.id))
        .innerJoin(courses, eq(students.courseId, courses.id))
        .where(whereClause)
        .orderBy(orderClause, desc(students.id))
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
    const mapped = handleDbError(error, 'Failed to fetch student records.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function exportStudentsCsv(req: Request, res: Response): Promise<void> {
  try {
    const whereClause = buildStudentFilters(req.query);
    const rows = await db
      .select({
        studentId: students.studentId,
        fullName: students.fullName,
        email: students.email,
        phone: students.phone,
        gender: students.gender,
        dateOfBirth: students.dateOfBirth,
        department: departments.name,
        course: courses.title,
        admissionDate: students.admissionDate,
        status: students.status,
        address: students.address,
      })
      .from(students)
      .innerJoin(departments, eq(students.departmentId, departments.id))
      .innerJoin(courses, eq(students.courseId, courses.id))
      .where(whereClause)
      .orderBy(asc(students.studentId));

    const escapeCsv = (value: unknown) => {
      const str = String(value ?? '');
      // Guard spreadsheet formula injection on exported CSV cells
      const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safeStr.replaceAll('"', '""')}"`;
    };

    const header = [
      'Student ID',
      'Full Name',
      'Email',
      'Phone',
      'Gender',
      'Date of Birth',
      'Department',
      'Course',
      'Admission Date',
      'Status',
      'Address',
    ].join(',');

    const lines = rows.map((r) =>
      [
        r.studentId,
        r.fullName,
        r.email,
        r.phone,
        r.gender,
        r.dateOfBirth,
        r.department,
        r.course,
        r.admissionDate,
        r.status,
        r.address,
      ]
        .map(escapeCsv)
        .join(','),
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="students-export.csv"');
    res.send([header, ...lines].join('\n'));
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to export student records.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function getStudentById(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid student record ID.' });
    return;
  }

  try {
    const rows = await db
      .select({
        id: students.id,
        studentId: students.studentId,
        fullName: students.fullName,
        email: students.email,
        phone: students.phone,
        gender: students.gender,
        dateOfBirth: students.dateOfBirth,
        address: students.address,
        departmentId: students.departmentId,
        departmentName: departments.name,
        departmentCode: departments.code,
        departmentHead: departments.headName,
        courseId: students.courseId,
        courseTitle: courses.title,
        courseCode: courses.code,
        courseDuration: courses.durationLabel,
        courseLevel: courses.level,
        courseCredits: courses.credits,
        admissionDate: students.admissionDate,
        status: students.status,
        guardianName: students.guardianName,
        guardianPhone: students.guardianPhone,
        avatarUrl: students.avatarUrl,
        createdAt: students.createdAt,
        updatedAt: students.updatedAt,
      })
      .from(students)
      .innerJoin(departments, eq(students.departmentId, departments.id))
      .innerJoin(courses, eq(students.courseId, courses.id))
      .where(eq(students.id, id))
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    res.json({ data: rows[0] });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to load student details.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function createStudent(req: Request, res: Response): Promise<void> {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid student details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    // Ensure selected course belongs to the selected department
    const [courseRow] = await db
      .select({ id: courses.id, departmentId: courses.departmentId })
      .from(courses)
      .where(eq(courses.id, parsed.data.courseId))
      .limit(1);

    if (!courseRow) {
      res.status(400).json({ error: 'The selected course does not exist.' });
      return;
    }
    if (courseRow.departmentId !== parsed.data.departmentId) {
      res.status(400).json({
        error: 'The selected course does not belong to the chosen department.',
      });
      return;
    }

    const [created] = await db
      .insert(students)
      .values({
        studentId: parsed.data.studentId,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        gender: parsed.data.gender,
        dateOfBirth: parsed.data.dateOfBirth,
        address: parsed.data.address,
        departmentId: parsed.data.departmentId,
        courseId: parsed.data.courseId,
        admissionDate: parsed.data.admissionDate,
        status: parsed.data.status,
        guardianName: parsed.data.guardianName,
        guardianPhone: parsed.data.guardianPhone,
        avatarUrl: parsed.data.avatarUrl,
      })
      .returning();

    res.status(201).json({
      message: 'Student added successfully.',
      data: created,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to create student record.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function updateStudent(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid student record ID.' });
    return;
  }

  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid student details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const [courseRow] = await db
      .select({ id: courses.id, departmentId: courses.departmentId })
      .from(courses)
      .where(eq(courses.id, parsed.data.courseId))
      .limit(1);

    if (!courseRow) {
      res.status(400).json({ error: 'The selected course does not exist.' });
      return;
    }
    if (courseRow.departmentId !== parsed.data.departmentId) {
      res.status(400).json({
        error: 'The selected course does not belong to the chosen department.',
      });
      return;
    }

    const [updated] = await db
      .update(students)
      .set({
        studentId: parsed.data.studentId,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        gender: parsed.data.gender,
        dateOfBirth: parsed.data.dateOfBirth,
        address: parsed.data.address,
        departmentId: parsed.data.departmentId,
        courseId: parsed.data.courseId,
        admissionDate: parsed.data.admissionDate,
        status: parsed.data.status,
        guardianName: parsed.data.guardianName,
        guardianPhone: parsed.data.guardianPhone,
        avatarUrl: parsed.data.avatarUrl,
        updatedAt: new Date(),
      })
      .where(eq(students.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    res.json({
      message: 'Student updated successfully.',
      data: updated,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to update student record.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}

export async function deleteStudent(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid student record ID.' });
    return;
  }

  try {
    const [deleted] = await db
      .delete(students)
      .where(eq(students.id, id))
      .returning({ id: students.id, fullName: students.fullName });

    if (!deleted) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    res.json({
      message: 'Student record deleted successfully.',
      data: deleted,
    });
  } catch (error) {
    const mapped = handleDbError(error, 'Failed to delete student record.');
    res.status(mapped.status).json({ error: mapped.message });
  }
}
