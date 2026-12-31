import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Building2,
  Eye,
  MapPin,
  Mail,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { departmentApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusText } from '../components/ui/StatusText';
import type { Department, DepartmentDetail } from '../types';

interface DepartmentFormState {
  code: string;
  name: string;
  headName: string;
  officeLocation: string;
  phone: string;
  email: string;
  description: string;
}

const emptyForm: DepartmentFormState = {
  code: '',
  name: '',
  headName: '',
  officeLocation: '',
  phone: '',
  email: '',
  description: '',
};

export function DepartmentsPage() {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<'all' | 'students' | 'teachers'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [form, setForm] = useState<DepartmentFormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<DepartmentDetail | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await departmentApi.list(search || undefined);
      setDepartments(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load departments.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (dept: Department) => {
    setEditing(dept);
    setForm({
      code: dept.code,
      name: dept.name,
      headName: dept.headName ?? '',
      officeLocation: dept.officeLocation ?? '',
      phone: dept.phone ?? '',
      email: dept.email ?? '',
      description: dept.description ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openDetailModal = async (dept: Department) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetail(null);
    try {
      const data = await departmentApi.getById(dept.id);
      setDetail(data);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load department details.'), 'error');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (editing) {
        const res = await departmentApi.update(editing.id, payload);
        showToast(res.message || 'Department updated.');
      } else {
        const res = await departmentApi.create(payload);
        showToast(res.message || 'Department created.');
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save department.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await departmentApi.remove(deleteTarget.id);
      showToast(res.message || 'Department deleted.');
      setDeleteTarget(null);
      loadDepartments();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete department.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15';
  const labelClass = 'block text-xs font-semibold text-[#334155]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B1F3A]">
            Departments
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Organize academic departments and inspect their linked courses, faculty, and students.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] shadow-sm shadow-[#1D4ED8]/20 transition-colors whitespace-nowrap shrink-0 w-fit"
        >
          <Plus className="h-4 w-4" />
          Add department
        </button>
      </div>

      {/* Search bar */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search departments by name, code, or chair..."
          className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-5 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Interactive Enrollment Distribution Charts */}
      {!loading && departments.length > 0 && (() => {
        const pieColors = ['#2563EB', '#4F46E5', '#0D9488', '#D97706', '#059669', '#BE123C'];
        const totalStudents = departments.reduce((sum, d) => sum + d.studentCount, 0);
        const barData = departments.map((d) => ({
          id: d.id,
          code: d.code,
          name: d.name,
          students: d.studentCount,
          courses: d.courseCount,
          teachers: d.teacherCount,
        }));
        const pieData = departments
          .map((d, idx) => ({
            id: d.id,
            code: d.code,
            name: d.name,
            value: d.studentCount,
            color: pieColors[idx % pieColors.length],
          }))
          .filter((d) => d.value > 0);

        const handleSelectDepartmentById = (deptId?: number) => {
          if (!deptId) return;
          const match = departments.find((d) => d.id === deptId);
          if (match) openDetailModal(match);
        };

        return (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    Department comparison
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Click any bar to inspect the department&apos;s students, faculty, and courses.
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-[#F1F5FA] p-1">
                  {([
                    { key: 'all', label: 'All' },
                    { key: 'students', label: 'Students' },
                    { key: 'teachers', label: 'Faculty' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setChartMetric(tab.key)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        chartMetric === tab.key
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#475569]">
                {(chartMetric === 'all' || chartMetric === 'students') && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />
                    Students
                  </span>
                )}
                {chartMetric === 'all' && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#4F46E5]" />
                    Courses
                  </span>
                )}
                {(chartMetric === 'all' || chartMetric === 'teachers') && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#0D9488]" />
                    Faculty
                  </span>
                )}
              </div>

              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="code"
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F1F5FA' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(value: unknown, name: unknown) => [
                        String(value),
                        name === 'students'
                          ? 'Students'
                          : name === 'courses'
                            ? 'Courses'
                            : 'Faculty',
                      ]}
                      labelFormatter={(_label, payload) =>
                        payload?.[0]?.payload?.name ?? String(_label)
                      }
                    />
                    {(chartMetric === 'all' || chartMetric === 'students') && (
                      <Bar
                        dataKey="students"
                        fill="#2563EB"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                        className="cursor-pointer"
                        onClick={(entry) =>
                          handleSelectDepartmentById((entry as { id?: number })?.id)
                        }
                      />
                    )}
                    {chartMetric === 'all' && (
                      <Bar
                        dataKey="courses"
                        fill="#4F46E5"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                        className="cursor-pointer"
                        onClick={(entry) =>
                          handleSelectDepartmentById((entry as { id?: number })?.id)
                        }
                      />
                    )}
                    {(chartMetric === 'all' || chartMetric === 'teachers') && (
                      <Bar
                        dataKey="teachers"
                        fill="#0D9488"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={36}
                        className="cursor-pointer"
                        onClick={(entry) =>
                          handleSelectDepartmentById((entry as { id?: number })?.id)
                        }
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6 flex flex-col">
              <div>
                <h2 className="text-base font-semibold text-[#0B1F3A]">
                  Enrollment share
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Percentage of students enrolled across departments.
                </p>
              </div>

              {pieData.length === 0 ? (
                <div className="flex flex-1 items-center justify-center py-12 text-sm text-[#64748B]">
                  No students enrolled in the matching departments.
                </div>
              ) : (
                <div className="mt-4 flex flex-1 flex-col sm:flex-row items-center gap-5">
                  <div className="relative h-52 w-52 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={86}
                          paddingAngle={2}
                          className="cursor-pointer focus:outline-none"
                          onClick={(entry) =>
                            handleSelectDepartmentById((entry as { id?: number })?.id)
                          }
                        >
                          {pieData.map((entry) => (
                            <Cell key={entry.id} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#E2E8F0',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                          formatter={(value: unknown, name: unknown) => {
                            const num = Number(value) || 0;
                            const pct = totalStudents > 0 ? Math.round((num / totalStudents) * 100) : 0;
                            return [`${num} students (${pct}%)`, String(name)];
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                        {totalStudents}
                      </span>
                      <span className="text-[11px] font-medium text-[#64748B]">
                        Students
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-2 text-xs">
                    {pieData.map((item) => {
                      const pct =
                        totalStudents > 0
                          ? Math.round((item.value / totalStudents) * 100)
                          : 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectDepartmentById(item.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F5F8FF] transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate font-medium text-[#334155]">
                              {item.name}
                            </span>
                          </span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                            {item.value} · {pct}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-xl border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white">
          <EmptyState
            icon={Building2}
            title={search ? 'No matching departments' : 'No departments configured'}
            description={
              search
                ? 'Try a different keyword to locate a department.'
                : 'Create academic departments before adding courses, teachers, and students.'
            }
            actionLabel={search ? undefined : 'Add department'}
            onAction={search ? undefined : openCreateModal}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((dept, index) => {
            const deptAccents = [
              { top: 'border-t-[#2563EB]', code: 'text-[#1D4ED8]', btn: 'hover:bg-[#EFF6FF] hover:text-[#1D4ED8] hover:border-[#93C5FD]' },
              { top: 'border-t-[#4F46E5]', code: 'text-[#4338CA]', btn: 'hover:bg-[#EEF2FF] hover:text-[#4338CA] hover:border-[#A5B4FC]' },
              { top: 'border-t-[#0D9488]', code: 'text-[#0F766E]', btn: 'hover:bg-[#F0FDFA] hover:text-[#0F766E] hover:border-[#5EEAD4]' },
              { top: 'border-t-[#D97706]', code: 'text-[#B45309]', btn: 'hover:bg-[#FFFBEB] hover:text-[#B45309] hover:border-[#FCD34D]' },
              { top: 'border-t-[#059669]', code: 'text-[#047857]', btn: 'hover:bg-[#ECFDF5] hover:text-[#047857] hover:border-[#6EE7B7]' },
            ];
            const accent = deptAccents[index % deptAccents.length];
            return (
              <article
                key={dept.id}
                className={`flex flex-col rounded-xl border border-[#E2E8F0] border-t-2 ${accent.top} bg-white p-6 transition-shadow hover:shadow-sm`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`font-mono text-xs font-semibold ${accent.code}`}>
                      {dept.code}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-[#0B1F3A] truncate">
                      {dept.name}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(dept)}
                      aria-label={`Edit ${dept.name}`}
                      className="rounded-md p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#1D4ED8]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(dept)}
                      aria-label={`Delete ${dept.name}`}
                      className="rounded-md p-1.5 text-[#475569] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 text-sm text-[#64748B] line-clamp-2 flex-1">
                  {dept.description || 'Academic department administering degree programs and faculty.'}
                </p>

                <div className="mt-4 space-y-1 text-xs text-[#475569]">
                  {dept.headName && (
                    <p>
                      <span className="font-medium text-[#334155]">Chair:</span>{' '}
                      {dept.headName}
                    </p>
                  )}
                  {dept.officeLocation && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#64748B]" />
                      {dept.officeLocation}
                    </p>
                  )}
                  {dept.email && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                      <span className="truncate">{dept.email}</span>
                    </p>
                  )}
                </div>

                <div className="mt-5 grid grid-cols-3 border-t border-[#E2E8F0] pt-4 text-center">
                  <div>
                    <p className="font-mono text-lg font-semibold text-[#1D4ED8] tabular-nums">
                      {dept.studentCount}
                    </p>
                    <p className="text-xs text-[#64748B]">Students</p>
                  </div>
                  <div className="border-x border-[#E2E8F0]">
                    <p className="font-mono text-lg font-semibold text-[#4338CA] tabular-nums">
                      {dept.courseCount}
                    </p>
                    <p className="text-xs text-[#64748B]">Courses</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-[#0F766E] tabular-nums">
                      {dept.teacherCount}
                    </p>
                    <p className="text-xs text-[#64748B]">Faculty</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openDetailModal(dept)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] ${accent.btn} transition-colors`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  View students & courses
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit department' : 'Add department'}
        subtitle="Manage department identity, chair, and office details."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="d-code" className={labelClass}>
                Department code *
              </label>
              <input
                id="d-code"
                required
                placeholder="CS"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className={`${inputClass} font-mono uppercase`}
              />
            </div>

            <div>
              <label htmlFor="d-head" className={labelClass}>
                Department chair
              </label>
              <input
                id="d-head"
                placeholder="Prof. Elena Novak"
                value={form.headName}
                onChange={(e) => setForm({ ...form, headName: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="d-name" className={labelClass}>
                Department name *
              </label>
              <input
                id="d-name"
                required
                placeholder="Computer Science"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="d-office" className={labelClass}>
                Office location
              </label>
              <input
                id="d-office"
                placeholder="Turing Hall, Room 310"
                value={form.officeLocation}
                onChange={(e) => setForm({ ...form, officeLocation: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="d-phone" className={labelClass}>
                Phone
              </label>
              <input
                id="d-phone"
                type="tel"
                placeholder="+1 555-0100"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="d-email" className={labelClass}>
                Department email
              </label>
              <input
                id="d-email"
                type="email"
                placeholder="cs-office@northgate.edu"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="d-desc" className={labelClass}>
                Description
              </label>
              <textarea
                id="d-desc"
                rows={3}
                placeholder="Brief overview of academic focus and facilities."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              {submitting
                ? 'Saving...'
                : editing
                  ? 'Save changes'
                  : 'Create department'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Department detail modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail ? `${detail.name} (${detail.code})` : 'Department details'}
        subtitle={detail?.headName ? `Chair: ${detail.headName}` : undefined}
        maxWidthClass="max-w-3xl"
      >
        {detailLoading || !detail ? (
          <div className="py-10 text-center text-sm text-[#64748B]">
            Loading department records...
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Courses ({detail.courses.length})
              </h3>
              <div className="mt-2.5 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                {detail.courses.length === 0 ? (
                  <p className="p-4 text-sm text-[#64748B]">No courses assigned yet.</p>
                ) : (
                  detail.courses.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#0F172A]">{c.title}</p>
                        <p className="font-mono text-xs text-[#64748B]">
                          {c.code} · {c.level}
                        </p>
                      </div>
                      <span className="text-xs text-[#475569] whitespace-nowrap">
                        {c.durationLabel} · {c.credits} cr
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Faculty ({detail.teachers.length})
              </h3>
              <div className="mt-2.5 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                {detail.teachers.length === 0 ? (
                  <p className="p-4 text-sm text-[#64748B]">No faculty assigned yet.</p>
                ) : (
                  detail.teachers.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#0F172A]">{t.fullName}</p>
                        <p className="text-xs text-[#64748B]">
                          {t.employeeId} · {t.specialization || t.email}
                        </p>
                      </div>
                      <StatusText status={t.status} />
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Enrolled students ({detail.students.length})
              </h3>
              <div className="mt-2.5 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] max-h-64 overflow-y-auto">
                {detail.students.length === 0 ? (
                  <p className="p-4 text-sm text-[#64748B]">No students enrolled yet.</p>
                ) : (
                  detail.students.map((s) => (
                    <Link
                      key={s.id}
                      to={`/students/${s.id}`}
                      onClick={() => setDetailOpen(false)}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm hover:bg-[#F8FAFC]"
                    >
                      <div>
                        <p className="font-medium text-[#0F172A] hover:text-[#1E40AF]">
                          {s.fullName}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          <span className="font-mono">{s.studentId}</span> · {s.courseTitle}
                        </p>
                      </div>
                      <StatusText status={s.status} />
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete department"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.name} (${deleteTarget.code})? Departments linked to courses, faculty, or students cannot be removed.`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
