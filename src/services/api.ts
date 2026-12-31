import axios, { AxiosError } from 'axios';
import { auth } from '../lib/firebase';
import type {
  AdminRole,
  AdminStatus,
  AdminUser,
  Course,
  DashboardStats,
  Department,
  DepartmentDetail,
  PaginatedResponse,
  Student,
  Teacher,
} from '../types';

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

// Attach a fresh short-lived Firebase ID token to every outgoing API request
apiClient.interceptors.request.use(async (config) => {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const axErr = error as AxiosError<{ error?: string }>;
    if (axErr.response?.data?.error) {
      return axErr.response.data.error;
    }
    if (axErr.message) {
      return axErr.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const authApi = {
  me: async () => {
    const res = await apiClient.get<{ data: AdminUser }>('/auth/me');
    return res.data.data;
  },
};

export const dashboardApi = {
  stats: async () => {
    const res = await apiClient.get<DashboardStats>('/dashboard/stats');
    return res.data;
  },
};

export interface StudentQueryParams {
  search?: string;
  departmentId?: string;
  courseId?: string;
  status?: string;
  gender?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const studentApi = {
  list: async (params: StudentQueryParams) => {
    const res = await apiClient.get<PaginatedResponse<Student>>('/students', { params });
    return res.data;
  },
  getById: async (id: number) => {
    const res = await apiClient.get<{ data: Student }>(`/students/${id}`);
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<{ message: string; data: Student }>('/students', payload);
    return res.data;
  },
  update: async (id: number, payload: Record<string, unknown>) => {
    const res = await apiClient.put<{ message: string; data: Student }>(`/students/${id}`, payload);
    return res.data;
  },
  remove: async (id: number) => {
    const res = await apiClient.delete<{ message: string }>(`/students/${id}`);
    return res.data;
  },
  exportCsv: async (params: StudentQueryParams) => {
    const res = await apiClient.get<Blob>('/students/export/csv', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
};

export interface TeacherQueryParams {
  search?: string;
  departmentId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export const teacherApi = {
  list: async (params: TeacherQueryParams) => {
    const res = await apiClient.get<PaginatedResponse<Teacher>>('/teachers', { params });
    return res.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<{ message: string; data: Teacher }>('/teachers', payload);
    return res.data;
  },
  update: async (id: number, payload: Record<string, unknown>) => {
    const res = await apiClient.put<{ message: string; data: Teacher }>(`/teachers/${id}`, payload);
    return res.data;
  },
  remove: async (id: number) => {
    const res = await apiClient.delete<{ message: string }>(`/teachers/${id}`);
    return res.data;
  },
};

export interface CourseQueryParams {
  search?: string;
  departmentId?: string;
  level?: string;
}

export const courseApi = {
  list: async (params?: CourseQueryParams) => {
    const res = await apiClient.get<{ data: Course[] }>('/courses', { params });
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<{ message: string; data: Course }>('/courses', payload);
    return res.data;
  },
  update: async (id: number, payload: Record<string, unknown>) => {
    const res = await apiClient.put<{ message: string; data: Course }>(`/courses/${id}`, payload);
    return res.data;
  },
  remove: async (id: number) => {
    const res = await apiClient.delete<{ message: string }>(`/courses/${id}`);
    return res.data;
  },
};

export const departmentApi = {
  list: async (search?: string) => {
    const res = await apiClient.get<{ data: Department[] }>('/departments', {
      params: search ? { search } : undefined,
    });
    return res.data.data;
  },
  getById: async (id: number) => {
    const res = await apiClient.get<{ data: DepartmentDetail }>(`/departments/${id}`);
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<{ message: string; data: Department }>('/departments', payload);
    return res.data;
  },
  update: async (id: number, payload: Record<string, unknown>) => {
    const res = await apiClient.put<{ message: string; data: Department }>(`/departments/${id}`, payload);
    return res.data;
  },
  remove: async (id: number) => {
    const res = await apiClient.delete<{ message: string }>(`/departments/${id}`);
    return res.data;
  },
};

export const adminApi = {
  list: async () => {
    const res = await apiClient.get<{ data: AdminUser[] }>('/admins');
    return res.data.data;
  },
  create: async (payload: {
    fullName: string;
    email: string;
    role: AdminRole;
    password?: string;
  }) => {
    const res = await apiClient.post<{ message: string; data: AdminUser }>('/admins', payload);
    return res.data;
  },
  update: async (
    id: number,
    payload: { fullName?: string; role?: AdminRole; status?: AdminStatus },
  ) => {
    const res = await apiClient.put<{ message: string; data: AdminUser }>(`/admins/${id}`, payload);
    return res.data;
  },
  remove: async (id: number) => {
    const res = await apiClient.delete<{ message: string }>(`/admins/${id}`);
    return res.data;
  },
};
