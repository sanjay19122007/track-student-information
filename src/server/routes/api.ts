import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { getDashboardStats } from '../controllers/dashboardController.ts';
import {
  createStudent,
  deleteStudent,
  exportStudentsCsv,
  getStudentById,
  listStudents,
  updateStudent,
} from '../controllers/studentController.ts';
import {
  createTeacher,
  deleteTeacher,
  listTeachers,
  updateTeacher,
} from '../controllers/teacherController.ts';
import {
  createCourse,
  deleteCourse,
  listCourses,
  updateCourse,
} from '../controllers/courseController.ts';
import {
  createDepartment,
  deleteDepartment,
  getDepartmentById,
  listDepartments,
  updateDepartment,
} from '../controllers/departmentController.ts';
import {
  createAdmin,
  deleteAdmin,
  getCurrentAdmin,
  listAdmins,
  updateAdmin,
} from '../controllers/adminController.ts';

const router = Router();

// All routes below require a verified Firebase ID token and active admin record
router.use(requireAuth);

// Auth profile
router.get('/auth/me', getCurrentAdmin);

// Dashboard analytics
router.get('/dashboard/stats', getDashboardStats);

// Students
router.get('/students/export/csv', exportStudentsCsv);
router.get('/students', listStudents);
router.get('/students/:id', getStudentById);
router.post('/students', createStudent);
router.put('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);

// Teachers
router.get('/teachers', listTeachers);
router.post('/teachers', createTeacher);
router.put('/teachers/:id', updateTeacher);
router.delete('/teachers/:id', deleteTeacher);

// Courses
router.get('/courses', listCourses);
router.post('/courses', createCourse);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);

// Departments
router.get('/departments', listDepartments);
router.get('/departments/:id', getDepartmentById);
router.post('/departments', createDepartment);
router.put('/departments/:id', updateDepartment);
router.delete('/departments/:id', deleteDepartment);

// Authorized Administrators
router.get('/admins', listAdmins);
router.post('/admins', requireRole(['super_admin', 'admin']), createAdmin);
router.put('/admins/:id', requireRole(['super_admin', 'admin']), updateAdmin);
router.delete('/admins/:id', requireRole(['super_admin']), deleteAdmin);

export default router;
