export type AdminRole = 'super_admin' | 'admin' | 'registrar';
export type AdminStatus = 'active' | 'invited' | 'disabled';
export type StudentStatus = 'active' | 'graduated' | 'on_leave' | 'suspended';
export type TeacherStatus = 'active' | 'on_leave' | 'inactive';
export type Gender = 'Male' | 'Female' | 'Other';
export type CourseLevel = 'Undergraduate' | 'Postgraduate' | 'Diploma' | 'Certificate';

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: AdminRole;
  status: AdminStatus;
  linked: boolean;
  hasPasswordHash: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: number;
  code: string;
  name: string;
  headName: string;
  officeLocation: string;
  phone: string;
  email: string;
  description: string;
  courseCount: number;
  teacherCount: number;
  studentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentDetail extends Omit<Department, 'courseCount' | 'teacherCount' | 'studentCount'> {
  courses: Array<{
    id: number;
    code: string;
    title: string;
    level: CourseLevel;
    durationLabel: string;
    credits: number;
  }>;
  teachers: Array<{
    id: number;
    employeeId: string;
    fullName: string;
    email: string;
    specialization: string;
    status: TeacherStatus;
  }>;
  students: Array<{
    id: number;
    studentId: string;
    fullName: string;
    email: string;
    courseTitle: string;
    status: StudentStatus;
  }>;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  durationMonths: number;
  durationLabel: string;
  credits: number;
  level: CourseLevel;
  description: string;
  studentCount: number;
  teacherCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Teacher {
  id: number;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender;
  qualification: string;
  specialization: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  courseId: number | null;
  courseTitle: string | null;
  courseCode: string | null;
  hireDate: string;
  status: TeacherStatus;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Student {
  id: number;
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender;
  dateOfBirth: string;
  address: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  departmentHead?: string;
  courseId: number;
  courseTitle: string;
  courseCode: string;
  courseDuration?: string;
  courseLevel?: CourseLevel;
  courseCredits?: number;
  admissionDate: string;
  status: StudentStatus;
  guardianName: string;
  guardianPhone: string;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface DashboardStats {
  totals: {
    students: number;
    activeStudents: number;
    teachers: number;
    courses: number;
    departments: number;
  };
  departmentBreakdown: Array<{
    departmentId: number;
    code: string;
    name: string;
    studentCount: number;
    teacherCount: number;
    courseCount: number;
  }>;
  statusBreakdown: Array<{
    status: string;
    count: number;
  }>;
  genderBreakdown: Array<{
    gender: string;
    count: number;
  }>;
  admissionTrend: Array<{
    month: string;
    count: number;
  }>;
  recentStudents: Array<{
    id: number;
    studentId: string;
    fullName: string;
    email: string;
    admissionDate: string;
    status: StudentStatus;
    avatarUrl: string;
    departmentName: string;
    departmentCode: string;
    courseTitle: string;
    courseCode: string;
  }>;
  topCourses: Array<{
    id: number;
    code: string;
    title: string;
    departmentCode: string;
    studentCount: number;
  }>;
}
