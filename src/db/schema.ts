import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

/**
 * Authorized administrator accounts.
 * Links Firebase Auth UID on sign-in and stores optional bcrypt password hashes
 * for deployment portability.
 */
export const admins = pgTable(
  'admins',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash'),
    role: text('role').notNull().default('registrar'), // 'super_admin' | 'admin' | 'registrar'
    status: text('status').notNull().default('active'), // 'active' | 'invited' | 'disabled'
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('admins_email_idx').on(table.email)],
);

/**
 * Academic departments table.
 */
export const departments = pgTable(
  'departments',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    name: text('name').notNull().unique(),
    headName: text('head_name').notNull().default(''),
    officeLocation: text('office_location').notNull().default(''),
    phone: text('phone').notNull().default(''),
    email: text('email').notNull().default(''),
    description: text('description').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('departments_code_idx').on(table.code)],
);

/**
 * Academic courses / degree programs table.
 */
export const courses = pgTable(
  'courses',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    title: text('title').notNull(),
    departmentId: integer('department_id')
      .notNull()
      .references(() => departments.id, { onDelete: 'restrict' }),
    durationMonths: integer('duration_months').notNull().default(48),
    durationLabel: text('duration_label').notNull().default('4 Years'),
    credits: integer('credits').notNull().default(120),
    level: text('level').notNull().default('Undergraduate'), // 'Undergraduate' | 'Postgraduate' | 'Diploma' | 'Certificate'
    description: text('description').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('courses_department_idx').on(table.departmentId)],
);

/**
 * Faculty / teacher records table.
 */
export const teachers = pgTable(
  'teachers',
  {
    id: serial('id').primaryKey(),
    employeeId: text('employee_id').notNull().unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone').notNull(),
    gender: text('gender').notNull(), // 'Male' | 'Female' | 'Other'
    qualification: text('qualification').notNull().default(''),
    specialization: text('specialization').notNull().default(''),
    departmentId: integer('department_id')
      .notNull()
      .references(() => departments.id, { onDelete: 'restrict' }),
    courseId: integer('course_id').references(() => courses.id, {
      onDelete: 'set null',
    }),
    hireDate: text('hire_date').notNull(), // YYYY-MM-DD
    status: text('status').notNull().default('active'), // 'active' | 'on_leave' | 'inactive'
    avatarUrl: text('avatar_url').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('teachers_department_idx').on(table.departmentId),
    index('teachers_course_idx').on(table.courseId),
  ],
);

/**
 * Student records table.
 */
export const students = pgTable(
  'students',
  {
    id: serial('id').primaryKey(),
    studentId: text('student_id').notNull().unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone').notNull(),
    gender: text('gender').notNull(), // 'Male' | 'Female' | 'Other'
    dateOfBirth: text('date_of_birth').notNull(), // YYYY-MM-DD
    address: text('address').notNull(),
    departmentId: integer('department_id')
      .notNull()
      .references(() => departments.id, { onDelete: 'restrict' }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'restrict' }),
    admissionDate: text('admission_date').notNull(), // YYYY-MM-DD
    status: text('status').notNull().default('active'), // 'active' | 'graduated' | 'on_leave' | 'suspended'
    guardianName: text('guardian_name').notNull().default(''),
    guardianPhone: text('guardian_phone').notNull().default(''),
    avatarUrl: text('avatar_url').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('students_department_idx').on(table.departmentId),
    index('students_course_idx').on(table.courseId),
    index('students_admission_date_idx').on(table.admissionDate),
  ],
);

// Drizzle ORM Relations
export const departmentsRelations = relations(departments, ({ many }) => ({
  courses: many(courses),
  teachers: many(teachers),
  students: many(students),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  department: one(departments, {
    fields: [courses.departmentId],
    references: [departments.id],
  }),
  teachers: many(teachers),
  students: many(students),
}));

export const teachersRelations = relations(teachers, ({ one }) => ({
  department: one(departments, {
    fields: [teachers.departmentId],
    references: [departments.id],
  }),
  course: one(courses, {
    fields: [teachers.courseId],
    references: [courses.id],
  }),
}));

export const studentsRelations = relations(students, ({ one }) => ({
  department: one(departments, {
    fields: [students.departmentId],
    references: [departments.id],
  }),
  course: one(courses, {
    fields: [students.courseId],
    references: [courses.id],
  }),
}));

export type AdminRecord = typeof admins.$inferSelect;
export type DepartmentRecord = typeof departments.$inferSelect;
export type CourseRecord = typeof courses.$inferSelect;
export type TeacherRecord = typeof teachers.$inferSelect;
export type StudentRecord = typeof students.$inferSelect;
