import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Search, Pencil, Trash2, Users, X } from 'lucide-react';
import {
  courseApi,
  departmentApi,
  extractApiError,
  teacherApi,
} from '../services/api';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/ui/Avatar';
import { StatusText } from '../components/ui/StatusText';
import { Pagination } from '../components/ui/Pagination';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type {
  Course,
  Department,
  Gender,
  PaginationMeta,
  Teacher,
  TeacherStatus,
} from '../types';

interface TeacherFormState {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender;
  qualification: string;
  specialization: string;
  departmentId: string;
  courseId: string;
  hireDate: string;
  status: TeacherStatus;
  avatarUrl: string;
}

const initialTeacherForm = (departments: Department[]): TeacherFormState => ({
  employeeId: '',
  fullName: '',
  email: '',
  phone: '',
  gender: 'Male',
  qualification: '',
  specialization: '',
  departmentId: departments[0]?.id ? String(departments[0].id) : '',
  courseId: '',
  hireDate: new Date().toISOString().slice(0, 10),
  status: 'active',
  avatarUrl: '',
});

export function TeachersPage() {
  const { showToast } = useToast();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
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
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState<TeacherFormState>(initialTeacherForm([]));
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);
  const [deleting, setDeleting] = useState(false);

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
        showToast(extractApiError(err, 'Failed to load departments/courses.'), 'error');
      });
  }, [showToast]);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await teacherApi.list({
        search: search || undefined,
        departmentId: departmentId || undefined,
        status: status || undefined,
        page,
        limit: 10,
      });
      setTeachers(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load faculty records.'));
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, status, page]);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(initialTeacherForm(departments));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (teacher: Teacher) => {
    setEditing(teacher);
    setForm({
      employeeId: teacher.employeeId,
      fullName: teacher.fullName,
      email: teacher.email,
      phone: teacher.phone,
      gender: teacher.gender,
      qualification: teacher.qualification ?? '',
      specialization: teacher.specialization ?? '',
      departmentId: String(teacher.departmentId),
      courseId: teacher.courseId ? String(teacher.courseId) : '',
      hireDate: teacher.hireDate,
      status: teacher.status,
      avatarUrl: teacher.avatarUrl ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const availableCourses = courses.filter(
    (c) => !form.departmentId || String(c.departmentId) === form.departmentId,
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.departmentId) {
      setFormError('Please select a department.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        departmentId: Number(form.departmentId),
        courseId: form.courseId ? Number(form.courseId) : null,
      };
      if (editing) {
        const res = await teacherApi.update(editing.id, payload);
        showToast(res.message || 'Faculty record updated.');
      } else {
        const res = await teacherApi.create(payload);
        showToast(res.message || 'Faculty member added.');
      }
      setModalOpen(false);
      loadTeachers();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save faculty member.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await teacherApi.remove(deleteTarget.id);
      showToast(res.message || 'Faculty record deleted.');
      setDeleteTarget(null);
      loadTeachers();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete faculty member.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(search || departmentId || status);

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15';
  const labelClass = 'block text-xs font-semibold text-[#334155]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B1F3A]">
            Teachers
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Manage faculty members, qualifications, and department or course assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white hover:bg-[#0D9488] shadow-sm shadow-[#0D9488]/20 transition-colors whitespace-nowrap shrink-0 w-fit"
        >
          <Plus className="h-4 w-4" />
          Add teacher
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, employee ID, email, or specialization..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by department"
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#334155] focus:border-[#1E40AF] focus:outline-none"
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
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
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#334155] focus:border-[#1E40AF] focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="on_leave">On leave</option>
              <option value="inactive">Inactive</option>
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setDepartmentId('');
                  setStatus('');
                  setPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F1F5F9]"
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F0F9F8] text-xs font-semibold text-[#475569]">
                <th className="px-5 py-3">Faculty member</th>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Department & course</th>
                <th className="px-4 py-3">Specialization</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={7} className="px-5 py-4">
                      <div className="h-5 w-full animate-pulse rounded bg-[#F1F5F9]" />
                    </td>
                  </tr>
                ))
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={Users}
                      title={hasFilters ? 'No matching faculty' : 'No teachers added yet'}
                      description={
                        hasFilters
                          ? 'Try changing your search query or department filter.'
                          : 'Add faculty members and assign them to academic departments and courses.'
                      }
                      actionLabel={hasFilters ? undefined : 'Add teacher'}
                      onAction={hasFilters ? undefined : openCreateModal}
                    />
                  </td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-[#F2FBFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={teacher.fullName}
                          src={teacher.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-[#0F172A] truncate">
                            {teacher.fullName}
                          </p>
                          <p className="text-xs text-[#64748B] truncate">
                            {teacher.qualification || 'Faculty'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#334155] tabular-nums whitespace-nowrap">
                      {teacher.employeeId}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[#0F172A]">{teacher.departmentName}</p>
                      <p className="text-xs text-[#64748B] truncate max-w-[200px]">
                        {teacher.courseTitle || 'Unassigned course'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#475569] max-w-[180px] truncate">
                      {teacher.specialization || '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs text-[#0F172A] truncate max-w-[190px]">
                        {teacher.email}
                      </p>
                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                        {teacher.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={teacher.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(teacher)}
                          aria-label={`Edit ${teacher.fullName}`}
                          className="rounded-md p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#1E40AF]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(teacher)}
                          aria-label={`Delete ${teacher.fullName}`}
                          className="rounded-md p-1.5 text-[#475569] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit faculty member' : 'Add faculty member'}
        subtitle="Assign department, primary course, and contact details."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t-empid" className={labelClass}>
                Employee ID *
              </label>
              <input
                id="t-empid"
                required
                placeholder="FAC-1008"
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                className={`${inputClass} font-mono uppercase`}
              />
            </div>

            <div>
              <label htmlFor="t-name" className={labelClass}>
                Full name *
              </label>
              <input
                id="t-name"
                required
                placeholder="Dr. Marcus Reid"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="t-email" className={labelClass}>
                Email address *
              </label>
              <input
                id="t-email"
                type="email"
                required
                placeholder="faculty@northgate.edu"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="t-phone" className={labelClass}>
                Phone number *
              </label>
              <input
                id="t-phone"
                type="tel"
                required
                placeholder="+1 555-0122"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="t-gender" className={labelClass}>
                Gender *
              </label>
              <select
                id="t-gender"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                className={inputClass}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="t-hire" className={labelClass}>
                Hire date *
              </label>
              <input
                id="t-hire"
                type="date"
                required
                value={form.hireDate}
                onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="t-dept" className={labelClass}>
                Department *
              </label>
              <select
                id="t-dept"
                required
                value={form.departmentId}
                onChange={(e) =>
                  setForm({ ...form, departmentId: e.target.value, courseId: '' })
                }
                className={inputClass}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="t-course" className={labelClass}>
                Assigned course (optional)
              </label>
              <select
                id="t-course"
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className={inputClass}
              >
                <option value="">None assigned</option>
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="t-qual" className={labelClass}>
                Qualification
              </label>
              <input
                id="t-qual"
                placeholder="Ph.D. Computer Science"
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="t-spec" className={labelClass}>
                Specialization
              </label>
              <input
                id="t-spec"
                placeholder="Distributed Systems"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="t-status" className={labelClass}>
                Status
              </label>
              <select
                id="t-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as TeacherStatus })
                }
                className={inputClass}
              >
                <option value="active">Active</option>
                <option value="on_leave">On leave</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label htmlFor="t-avatar" className={labelClass}>
                Profile image URL (optional)
              </label>
              <input
                id="t-avatar"
                placeholder="https://..."
                value={form.avatarUrl}
                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0B1F3A] px-5 py-2 text-sm font-medium text-white hover:bg-[#132D52] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editing ? 'Save changes' : 'Add teacher'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete faculty record"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.fullName} (${deleteTarget.employeeId}) from the faculty roster?`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
