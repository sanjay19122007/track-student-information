import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Eye,
  Pencil,
  Trash2,
  ArrowUpDown,
  GraduationCap,
  X,
} from 'lucide-react';
import {
  courseApi,
  departmentApi,
  extractApiError,
  studentApi,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/ui/Avatar';
import { StatusText } from '../components/ui/StatusText';
import { Pagination } from '../components/ui/Pagination';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StudentFormModal } from '../components/forms/StudentFormModal';
import type { Course, Department, PaginationMeta, Student } from '../types';

export function StudentsPage() {
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('admissionDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    Promise.all([departmentApi.list(), courseApi.list()])
      .then(([depts, crs]) => {
        setDepartments(depts);
        setCourses(crs);
      })
      .catch((err) => {
        showToast(extractApiError(err, 'Failed to load filter options.'), 'error');
      });
  }, [showToast]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentApi.list({
        search: search || undefined,
        departmentId: departmentId || undefined,
        courseId: courseId || undefined,
        status: status || undefined,
        sortBy,
        sortDir,
        page,
        limit: 10,
      });
      setStudents(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load student records.'));
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, courseId, status, sortBy, sortDir, page]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearch('');
    setDepartmentId('');
    setCourseId('');
    setStatus('');
    setPage(1);
  };

  const hasFilters = Boolean(search || departmentId || courseId || status);

  const visibleCourses = departmentId
    ? courses.filter((c) => String(c.departmentId) === departmentId)
    : courses;

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await studentApi.remove(deleteTarget.id);
      showToast(res.message || 'Student deleted.');
      setDeleteTarget(null);
      fetchStudents();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete student.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await studentApi.exportCsv({
        search: search || undefined,
        departmentId: departmentId || undefined,
        courseId: courseId || undefined,
        status: status || undefined,
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `students-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('CSV export downloaded.');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to export CSV.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B1F3A]">
            Students
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Search, filter, update, and export student enrollment records.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#334155] hover:bg-[#F1F5FA] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#1D4ED8]" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingStudent(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] shadow-sm shadow-[#1D4ED8]/20 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add student
          </button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, student ID, or email..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
            />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              aria-label="Filter by department"
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setCourseId('');
                setPage(1);
              }}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by course"
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
            >
              <option value="">All courses</option>
              {visibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="on_leave">On leave</option>
              <option value="graduated">Graduated</option>
              <option value="suspended">Suspended</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F1F5F9] whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="border-b border-[#DC2626]/20 bg-[#FEF2F2] px-5 py-3 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F1F5FA] text-xs font-semibold text-[#475569]">
                <th className="px-5 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('fullName')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] whitespace-nowrap"
                  >
                    Student
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('studentId')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] whitespace-nowrap"
                  >
                    Student ID
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('department')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] whitespace-nowrap"
                  >
                    Department & course
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('admissionDate')}
                    className="inline-flex items-center gap-1 hover:text-[#0F172A] whitespace-nowrap"
                  >
                    Admitted
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={7} className="px-5 py-4">
                      <div className="h-5 w-full animate-pulse rounded bg-[#F1F5F9]" />
                    </td>
                  </tr>
                ))
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={GraduationCap}
                      title={hasFilters ? 'No matching students' : 'No students enrolled yet'}
                      description={
                        hasFilters
                          ? 'Try adjusting your search keywords or clearing active filters.'
                          : 'Add your first student record to begin managing enrollment.'
                      }
                      actionLabel={hasFilters ? 'Clear filters' : 'Add student'}
                      onAction={
                        hasFilters
                          ? handleClearFilters
                          : () => {
                              setEditingStudent(null);
                              setModalOpen(true);
                            }
                      }
                    />
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-[#F5F8FF] transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/students/${student.id}`}
                        className="flex items-center gap-3 group"
                      >
                        <Avatar
                          name={student.fullName}
                          src={student.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-[#0F172A] group-hover:text-[#1E40AF] truncate">
                            {student.fullName}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {student.gender} · DOB {student.dateOfBirth}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#334155] tabular-nums whitespace-nowrap">
                      {student.studentId}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[#0F172A] truncate max-w-[240px]">
                        {student.courseTitle}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {student.departmentName} · {student.courseCode}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs text-[#0F172A] truncate max-w-[200px]">
                        {student.email}
                      </p>
                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                        {student.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                      {student.admissionDate}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={student.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/students/${student.id}`}
                          aria-label={`View ${student.fullName}`}
                          className="rounded-md p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1F3A] transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStudent(student);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${student.fullName}`}
                          className="rounded-md p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#1E40AF] transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(student)}
                          aria-label={`Delete ${student.fullName}`}
                          className="rounded-md p-1.5 text-[#475569] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination meta={pagination} onPageChange={setPage} />
      </div>

      <StudentFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={fetchStudents}
        departments={departments}
        courses={courses}
        student={editingStudent}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete student record"
        description={
          deleteTarget
            ? `Permanently remove ${deleteTarget.fullName} (${deleteTarget.studentId}) from the student registry? This action cannot be undone.`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
