import { z } from 'zod';

const safeUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL is too long')
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/src/assets/images/')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Image URL must use http://, https://, or a local asset path.' },
  )
  .optional()
  .default('');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const departmentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Department code must be at least 2 characters')
    .max(12, 'Department code cannot exceed 12 characters')
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, 'Department name is required')
    .max(120, 'Department name cannot exceed 120 characters'),
  headName: z.string().trim().max(120).optional().default(''),
  officeLocation: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
  email: z
    .string()
    .trim()
    .refine((v) => !v || z.string().email().safeParse(v).success, {
      message: 'Please enter a valid department email address',
    })
    .optional()
    .default(''),
  description: z.string().trim().max(1000).optional().default(''),
});

export const courseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Course code is required')
    .max(20, 'Course code cannot exceed 20 characters')
    .transform((v) => v.toUpperCase()),
  title: z
    .string()
    .trim()
    .min(2, 'Course title is required')
    .max(160, 'Course title cannot exceed 160 characters'),
  departmentId: z.coerce
    .number()
    .int()
    .positive('Please select a valid department'),
  durationMonths: z.coerce
    .number()
    .int()
    .min(1, 'Duration must be at least 1 month')
    .max(120, 'Duration cannot exceed 120 months'),
  durationLabel: z.string().trim().min(1, 'Duration label is required').max(60),
  credits: z.coerce
    .number()
    .int()
    .min(1, 'Credits must be at least 1')
    .max(300, 'Credits cannot exceed 300'),
  level: z.enum(['Undergraduate', 'Postgraduate', 'Diploma', 'Certificate']),
  description: z.string().trim().max(1500).optional().default(''),
});

export const teacherSchema = z.object({
  employeeId: z
    .string()
    .trim()
    .min(3, 'Employee ID is required')
    .max(30, 'Employee ID cannot exceed 30 characters')
    .transform((v) => v.toUpperCase()),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name is required')
    .max(120, 'Full name cannot exceed 120 characters'),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  phone: z.string().trim().min(7, 'Please enter a valid phone number').max(30),
  gender: z.enum(['Male', 'Female', 'Other']),
  qualification: z.string().trim().max(120).optional().default(''),
  specialization: z.string().trim().max(160).optional().default(''),
  departmentId: z.coerce
    .number()
    .int()
    .positive('Please select a valid department'),
  courseId: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
    .optional()
    .transform((val) => (val === '' || val === undefined ? null : val)),
  hireDate: z
    .string()
    .trim()
    .regex(dateRegex, 'Hire date must be in YYYY-MM-DD format'),
  status: z.enum(['active', 'on_leave', 'inactive']).optional().default('active'),
  avatarUrl: safeUrlSchema,
});

export const studentSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(3, 'Student ID is required')
    .max(30, 'Student ID cannot exceed 30 characters')
    .transform((v) => v.toUpperCase()),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name is required')
    .max(120, 'Full name cannot exceed 120 characters'),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  phone: z.string().trim().min(7, 'Please enter a valid phone number').max(30),
  gender: z.enum(['Male', 'Female', 'Other']),
  dateOfBirth: z
    .string()
    .trim()
    .regex(dateRegex, 'Date of birth must be in YYYY-MM-DD format'),
  address: z
    .string()
    .trim()
    .min(4, 'Address is required')
    .max(400, 'Address cannot exceed 400 characters'),
  departmentId: z.coerce
    .number()
    .int()
    .positive('Please select a valid department'),
  courseId: z.coerce
    .number()
    .int()
    .positive('Please select a valid course'),
  admissionDate: z
    .string()
    .trim()
    .regex(dateRegex, 'Admission date must be in YYYY-MM-DD format'),
  status: z
    .enum(['active', 'graduated', 'on_leave', 'suspended'])
    .optional()
    .default('active'),
  guardianName: z.string().trim().max(120).optional().default(''),
  guardianPhone: z.string().trim().max(30).optional().default(''),
  avatarUrl: safeUrlSchema,
});

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  role: z.enum(['super_admin', 'admin', 'registrar']).default('registrar'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .optional()
    .or(z.literal('')),
});

export const updateAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  role: z.enum(['super_admin', 'admin', 'registrar']).optional(),
  status: z.enum(['active', 'invited', 'disabled']).optional(),
});

export function parsePositiveId(raw: string | undefined): number | null {
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export function extractPgCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const direct = (error as { code?: string }).code;
  if (typeof direct === 'string') return direct;
  const cause = (error as { cause?: unknown }).cause;
  if (cause && typeof cause === 'object') {
    const nested = (cause as { code?: string }).code;
    if (typeof nested === 'string') return nested;
  }
  return undefined;
}

export function handleDbError(error: unknown, fallbackMessage: string) {
  const code = extractPgCode(error);
  if (code === '23505') {
    return {
      status: 409,
      message: 'A record with this unique identifier or email already exists.',
    };
  }
  if (code === '23503') {
    return {
      status: 400,
      message:
        'This action cannot be completed because it references related records that are still in use or do not exist.',
    };
  }
  console.error('Database operation failed:', error);
  return {
    status: 500,
    message: fallbackMessage,
  };
}
