import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Search, Pencil, Trash2, BookOpen, X } from 'lucide-react';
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
import { courseApi, departmentApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type { Course, CourseLevel, Department } from '../types';

interface CourseFormState {
  code: string;
  title: string;
  departmentId: string;
  durationMonths: string;
  durationLabel: string;
  credits: string;
  level: CourseLevel;
  description: string;
}

const initialCourseForm = (departments: Department[]): CourseFormState => ({
  code: '',
  title: '',
  departmentId: departments[0]?.id ? String(departments[0].id) : '',
  durationMonths: '48',
  durationLabel: '4 Years · 8 Semesters',
  credits: '120',
  level: 'Undergraduate',
  description: '',
});

export function CoursesPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [level, setLevel] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pieMetric, setPieMetric] = useState<'students' | 'courses'>('students');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseFormState>(initialCourseForm([]));
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    departmentApi
      .list()
      .then(setDepartments)
      .catch((err) =>
        showToast(extractApiError(err, 'Failed to load departments.'), 'error'),
      );
  }, [showToast]);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await courseApi.list({
        search: search || undefined,
        departmentId: departmentId || undefined,
        level: level || undefined,
      });
      setCourses(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load courses.'));
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, level]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(initialCourseForm(departments));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (course: Course) => {
    setEditing(course);
    setForm({
      code: course.code,
      title: course.title,
      departmentId: String(course.departmentId),
      durationMonths: String(course.durationMonths),
      durationLabel: course.durationLabel,
      credits: String(course.credits),
      level: course.level,
      description: course.description ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        departmentId: Number(form.departmentId),
        durationMonths: Number(form.durationMonths),
        credits: Number(form.credits),
      };
      if (editing) {
        const res = await courseApi.update(editing.id, payload);
        showToast(res.message || 'Course updated.');
      } else {
        const res = await courseApi.create(payload);
        showToast(res.message || 'Course created.');
      }
      setModalOpen(false);
      loadCourses();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save course.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await courseApi.remove(deleteTarget.id);
      showToast(res.message || 'Course deleted.');
      setDeleteTarget(null);
      loadCourses();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete course.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(search || departmentId || level);

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15';
  const labelClass = 'block text-xs font-semibold text-[#334155]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B1F3A]">
            Courses
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Administer academic programs, duration, credit requirements, and department assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2 text-sm font-medium text-white hover:bg-[#4F46E5] shadow-sm shadow-[#4F46E5]/20 transition-colors whitespace-nowrap shrink-0 w-fit"
        >
          <Plus className="h-4 w-4" />
          Add course
        </button>
      </div>

      {/* Interactive Enrollment Distribution Charts */}
      {!loading && courses.length > 0 && (() => {
        const levelColorMap: Record<CourseLevel, string> = {
          Undergraduate: '#2563EB',
          Postgraduate: '#4F46E5',
          Diploma: '#0D9488',
          Certificate: '#D97706',
        };
        const chartCourses = [...courses]
          .sort((a, b) => b.studentCount - a.studentCount)
          .slice(0, 10)
          .map((c) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            departmentName: c.departmentName,
            level: c.level,
            studentCount: c.studentCount,
            teacherCount: c.teacherCount,
            fill: levelColorMap[c.level] ?? '#2563EB',
          }));

        const levelOrder: CourseLevel[] = [
          'Undergraduate',
          'Postgraduate',
          'Diploma',
          'Certificate',
        ];
        const levelData = levelOrder
          .map((lvl) => {
            const matching = courses.filter((c) => c.level === lvl);
            const value =
              pieMetric === 'students'
                ? matching.reduce((sum, c) => sum + c.studentCount, 0)
                : matching.length;
            return {
              level: lvl,
              value,
              courseCount: matching.length,
              studentCount: matching.reduce((sum, c) => sum + c.studentCount, 0),
              color: levelColorMap[lvl],
            };
          })
          .filter((item) => item.value > 0);

        const totalPieValue = levelData.reduce((sum, item) => sum + item.value, 0);

        const handleBarClick = (courseId?: number) => {
          if (!courseId) return;
          const match = courses.find((c) => c.id === courseId);
          if (match) openEditModal(match);
        };

        const handleLevelToggle = (targetLevel: string) => {
          setLevel((prev) => (prev === targetLevel ? '' : targetLevel));
        };

        return (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    Enrollment by course
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Click any bar to edit the course details and assignment.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                  {levelOrder.map((lvl) => (
                    <span key={lvl} className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: levelColorMap[lvl] }}
                      />
                      {lvl}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartCourses}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="code"
                      width={64}
                      tick={{ fill: '#334155', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F3F4FE' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(value: unknown, _name: unknown, item: unknown) => {
                        const row = (item as { payload?: (typeof chartCourses)[number] })?.payload;
                        return [
                          `${value} students · ${row?.teacherCount ?? 0} faculty`,
                          row?.title ?? 'Course',
                        ];
                      }}
                      labelFormatter={(_label, payload) => {
                        const row = payload?.[0]?.payload as (typeof chartCourses)[number] | undefined;
                        return row ? `${row.code} · ${row.departmentName} (${row.level})` : String(_label);
                      }}
                    />
                    <Bar
                      dataKey="studentCount"
                      radius={[0, 4, 4, 0]}
                      barSize={22}
                      className="cursor-pointer"
                      onClick={(entry) =>
                        handleBarClick((entry as { id?: number })?.id)
                      }
                    >
                      {chartCourses.map((entry) => (
                        <Cell key={entry.id} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6 flex flex-col">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    Distribution by level
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Click a segment to filter courses by program level.
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-[#F1F5FA] p-1">
                  {([
                    { key: 'students', label: 'Students' },
                    { key: 'courses', label: 'Courses' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setPieMetric(tab.key)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        pieMetric === tab.key
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {levelData.length === 0 ? (
                <div className="flex flex-1 items-center justify-center py-12 text-sm text-[#64748B]">
                  No data available for the selected filters.
                </div>
              ) : (
                <div className="mt-4 flex flex-1 flex-col sm:flex-row items-center gap-5">
                  <div className="relative h-52 w-52 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={levelData}
                          dataKey="value"
                          nameKey="level"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={86}
                          paddingAngle={2}
                          className="cursor-pointer focus:outline-none"
                          onClick={(entry) => {
                            const lvl = (entry as { level?: string })?.level;
                            if (lvl) handleLevelToggle(lvl);
                          }}
                        >
                          {levelData.map((entry) => (
                            <Cell
                              key={entry.level}
                              fill={entry.color}
                              stroke="#FFFFFF"
                              strokeWidth={2}
                              opacity={level && level !== entry.level ? 0.35 : 1}
                            />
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
                            const pct =
                              totalPieValue > 0 ? Math.round((num / totalPieValue) * 100) : 0;
                            return [
                              `${num} ${pieMetric} (${pct}%)`,
                              String(name),
                            ];
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                        {totalPieValue}
                      </span>
                      <span className="text-[11px] font-medium text-[#64748B]">
                        {pieMetric === 'students' ? 'Students' : 'Courses'}
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-2 text-xs">
                    {levelData.map((item) => {
                      const pct =
                        totalPieValue > 0
                          ? Math.round((item.value / totalPieValue) * 100)
                          : 0;
                      const isActive = level === item.level;
                      return (
                        <button
                          key={item.level}
                          type="button"
                          onClick={() => handleLevelToggle(item.level)}
                          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                            isActive ? 'bg-[#EEF2FF] ring-1 ring-[#4F46E5]/30' : 'hover:bg-[#F6F7FF]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate font-medium text-[#334155]">
                              {item.level}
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

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by course code, title, or description..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by department"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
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
              aria-label="Filter by level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#334155] focus:border-[#1E40AF] focus:outline-none"
            >
              <option value="">All levels</option>
              <option value="Undergraduate">Undergraduate</option>
              <option value="Postgraduate">Postgraduate</option>
              <option value="Diploma">Diploma</option>
              <option value="Certificate">Certificate</option>
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setDepartmentId('');
                  setLevel('');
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
              <tr className="border-b border-[#E2E8F0] bg-[#F3F4FE] text-xs font-semibold text-[#475569]">
                <th className="px-5 py-3">Course</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3 text-right">Credits</th>
                <th className="px-4 py-3 text-right">Students</th>
                <th className="px-4 py-3 text-right">Faculty</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={8} className="px-5 py-4">
                      <div className="h-5 w-full animate-pulse rounded bg-[#F1F5F9]" />
                    </td>
                  </tr>
                ))
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={BookOpen}
                      title={hasFilters ? 'No matching courses' : 'No courses created yet'}
                      description={
                        hasFilters
                          ? 'Try adjusting your search or level filter.'
                          : 'Add courses and link them to academic departments to begin enrolling students.'
                      }
                      actionLabel={hasFilters ? undefined : 'Add course'}
                      onAction={hasFilters ? undefined : openCreateModal}
                    />
                  </td>
                </tr>
              ) : (
                courses.map((course) => (
                  <tr key={course.id} className="hover:bg-[#F6F7FF] transition-colors">
                    <td className="px-5 py-4 max-w-[300px]">
                      <p className="font-medium text-[#0F172A]">{course.title}</p>
                      <p className="mt-0.5 font-mono text-xs font-medium text-[#4338CA]">
                        {course.code}
                      </p>
                      {course.description && (
                        <p className="mt-1 text-xs text-[#64748B] line-clamp-1">
                          {course.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-[#0F172A]">{course.departmentName}</p>
                      <p className="font-mono text-xs text-[#64748B]">
                        {course.departmentCode}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-[#334155]">
                      {course.level}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#475569] whitespace-nowrap">
                      {course.durationLabel}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-xs text-[#334155] tabular-nums">
                      {course.credits}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-sm font-medium text-[#0F172A] tabular-nums">
                      {course.studentCount}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-sm text-[#475569] tabular-nums">
                      {course.teacherCount}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(course)}
                          aria-label={`Edit ${course.title}`}
                          className="rounded-md p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#1E40AF]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(course)}
                          aria-label={`Delete ${course.title}`}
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
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit course' : 'Add course'}
        subtitle="Configure program code, academic department, duration, and credits."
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
              <label htmlFor="c-code" className={labelClass}>
                Course code *
              </label>
              <input
                id="c-code"
                required
                placeholder="CS-401"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className={`${inputClass} font-mono uppercase`}
              />
            </div>

            <div>
              <label htmlFor="c-level" className={labelClass}>
                Level *
              </label>
              <select
                id="c-level"
                value={form.level}
                onChange={(e) =>
                  setForm({ ...form, level: e.target.value as CourseLevel })
                }
                className={inputClass}
              >
                <option value="Undergraduate">Undergraduate</option>
                <option value="Postgraduate">Postgraduate</option>
                <option value="Diploma">Diploma</option>
                <option value="Certificate">Certificate</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="c-title" className={labelClass}>
                Course title *
              </label>
              <input
                id="c-title"
                required
                placeholder="B.S. Computer Science"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="c-dept" className={labelClass}>
                Department *
              </label>
              <select
                id="c-dept"
                required
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className={inputClass}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="c-duration-label" className={labelClass}>
                Duration label *
              </label>
              <input
                id="c-duration-label"
                required
                placeholder="4 Years · 8 Semesters"
                value={form.durationLabel}
                onChange={(e) => setForm({ ...form, durationLabel: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="c-duration-months" className={labelClass}>
                Duration (months) *
              </label>
              <input
                id="c-duration-months"
                type="number"
                min={1}
                max={120}
                required
                value={form.durationMonths}
                onChange={(e) => setForm({ ...form, durationMonths: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="c-credits" className={labelClass}>
                Total credits *
              </label>
              <input
                id="c-credits"
                type="number"
                min={1}
                max={300}
                required
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="c-desc" className={labelClass}>
                Description
              </label>
              <textarea
                id="c-desc"
                rows={3}
                placeholder="Summary of curriculum objectives and outcomes."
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
              {submitting ? 'Saving...' : editing ? 'Save changes' : 'Create course'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete course"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.title} (${deleteTarget.code})? Courses with enrolled students cannot be deleted.`
            : ''
        }
        loading={deleting}
      />
    </div>
  );
}
