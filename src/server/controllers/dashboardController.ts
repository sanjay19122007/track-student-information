import type { Request, Response } from 'express';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  courses,
  departments,
  students,
  teachers,
} from '../../db/schema.ts';

export async function getDashboardStats(_req: Request, res: Response): Promise<void> {
  try {
    const [
      studentCountRow,
      teacherCountRow,
      courseCountRow,
      departmentCountRow,
      activeStudentRow,
      departmentBreakdown,
      statusBreakdown,
      genderBreakdown,
      admissionTrend,
      recentStudents,
      topCourses,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(students),
      db.select({ count: sql<number>`count(*)::int` }).from(teachers),
      db.select({ count: sql<number>`count(*)::int` }).from(courses),
      db.select({ count: sql<number>`count(*)::int` }).from(departments),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(students)
        .where(eq(students.status, 'active')),
      db
        .select({
          departmentId: departments.id,
          code: departments.code,
          name: departments.name,
          studentCount: sql<number>`count(distinct ${students.id})::int`,
          teacherCount: sql<number>`count(distinct ${teachers.id})::int`,
          courseCount: sql<number>`count(distinct ${courses.id})::int`,
        })
        .from(departments)
        .leftJoin(students, eq(students.departmentId, departments.id))
        .leftJoin(teachers, eq(teachers.departmentId, departments.id))
        .leftJoin(courses, eq(courses.departmentId, departments.id))
        .groupBy(departments.id, departments.code, departments.name)
        .orderBy(desc(sql`count(distinct ${students.id})`), departments.name),
      db
        .select({
          status: students.status,
          count: sql<number>`count(*)::int`,
        })
        .from(students)
        .groupBy(students.status),
      db
        .select({
          gender: students.gender,
          count: sql<number>`count(*)::int`,
        })
        .from(students)
        .groupBy(students.gender),
      db
        .select({
          month: sql<string>`substring(${students.admissionDate} from 1 for 7)`,
          count: sql<number>`count(*)::int`,
        })
        .from(students)
        .groupBy(sql`substring(${students.admissionDate} from 1 for 7)`)
        .orderBy(sql`substring(${students.admissionDate} from 1 for 7)`)
        .limit(12),
      db
        .select({
          id: students.id,
          studentId: students.studentId,
          fullName: students.fullName,
          email: students.email,
          admissionDate: students.admissionDate,
          status: students.status,
          avatarUrl: students.avatarUrl,
          departmentName: departments.name,
          departmentCode: departments.code,
          courseTitle: courses.title,
          courseCode: courses.code,
        })
        .from(students)
        .innerJoin(departments, eq(students.departmentId, departments.id))
        .innerJoin(courses, eq(students.courseId, courses.id))
        .orderBy(desc(students.admissionDate), desc(students.createdAt))
        .limit(6),
      db
        .select({
          id: courses.id,
          code: courses.code,
          title: courses.title,
          departmentCode: departments.code,
          studentCount: sql<number>`count(${students.id})::int`,
        })
        .from(courses)
        .innerJoin(departments, eq(courses.departmentId, departments.id))
        .leftJoin(students, eq(students.courseId, courses.id))
        .groupBy(courses.id, courses.code, courses.title, departments.code)
        .orderBy(desc(sql`count(${students.id})`), courses.code)
        .limit(6),
    ]);

    res.json({
      totals: {
        students: studentCountRow[0]?.count ?? 0,
        activeStudents: activeStudentRow[0]?.count ?? 0,
        teachers: teacherCountRow[0]?.count ?? 0,
        courses: courseCountRow[0]?.count ?? 0,
        departments: departmentCountRow[0]?.count ?? 0,
      },
      departmentBreakdown,
      statusBreakdown,
      genderBreakdown,
      admissionTrend,
      recentStudents,
      topCourses,
    });
  } catch (error) {
    console.error('Failed to load dashboard stats:', error);
    res.status(500).json({ error: 'Unable to load dashboard analytics right now.' });
  }
}
