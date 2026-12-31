import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import {
  GraduationCap,
  Users,
  BookOpen,
  Building2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { dashboardApi, extractApiError } from '../services/api';
import { Avatar } from '../components/ui/Avatar';
import { StatusText } from '../components/ui/StatusText';
import type { DashboardStats } from '../types';

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  if (!year || !month) return monthKey;
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

const statusLabelMap: Record<string, string> = {
  active: 'Active',
  graduated: 'Graduated',
  on_leave: 'On leave',
  suspended: 'Suspended',
};

const statusBarColorMap: Record<string, string> = {
  active: 'bg-[#059669]',
  graduated: 'bg-[#2563EB]',
  on_leave: 'bg-[#D97706]',
  suspended: 'bg-[#DC2626]',
};

const deptCodeColorMap: Record<string, string> = {
  CS: 'text-[#1D4ED8]',
  DS: 'text-[#4F46E5]',
  EE: 'text-[#D97706]',
  BA: 'text-[#0D9488]',
  ME: 'text-[#BE123C]',
};

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dashboardApi.stats();
      setStats(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 h-80 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
          <div className="lg:col-span-5 h-80 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="rounded-xl border border-[#DC2626]/25 bg-white p-8 text-center">
        <p className="text-sm font-medium text-[#991B1B]">{error}</p>
        <button
          type="button"
          onClick={loadStats}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const totals = stats?.totals ?? {
    students: 0,
    activeStudents: 0,
    teachers: 0,
    courses: 0,
    departments: 0,
  };

  const kpiCards = [
    {
      label: 'Total students',
      value: totals.students,
      meta: `${totals.activeStudents} currently active`,
      icon: GraduationCap,
      to: '/students',
      topBorder: 'border-t-[#2563EB]',
      iconBg: 'bg-[#EFF6FF] text-[#1D4ED8]',
      hoverBorder: 'hover:border-[#93C5FD]',
    },
    {
      label: 'Faculty members',
      value: totals.teachers,
      meta: 'Assigned across departments',
      icon: Users,
      to: '/teachers',
      topBorder: 'border-t-[#0D9488]',
      iconBg: 'bg-[#F0FDFA] text-[#0F766E]',
      hoverBorder: 'hover:border-[#5EEAD4]',
    },
    {
      label: 'Academic courses',
      value: totals.courses,
      meta: 'Active degree programs',
      icon: BookOpen,
      to: '/courses',
      topBorder: 'border-t-[#D97706]',
      iconBg: 'bg-[#FFFBEB] text-[#B45309]',
      hoverBorder: 'hover:border-[#FCD34D]',
    },
    {
      label: 'Departments',
      value: totals.departments,
      meta: 'Operating academic units',
      icon: Building2,
      to: '/departments',
      topBorder: 'border-t-[#4F46E5]',
      iconBg: 'bg-[#EEF2FF] text-[#4338CA]',
      hoverBorder: 'hover:border-[#A5B4FC]',
    },
  ];

  const trendData = (stats?.admissionTrend ?? []).map((item) => ({
    ...item,
    label: formatMonthLabel(item.month),
  }));

  const deptChartData = (stats?.departmentBreakdown ?? []).map((item) => ({
    code: item.code,
    name: item.name,
    students: item.studentCount,
    teachers: item.teacherCount,
  }));

  const totalForStatus = Math.max(1, totals.students);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B1F3A]">
            Overview
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Live enrollment statistics and recent administrative activity.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadStats}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/students"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] shadow-sm shadow-[#1D4ED8]/20 transition-colors whitespace-nowrap shrink-0"
          >
            Manage students
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`group rounded-xl border border-[#E2E8F0] border-t-2 ${card.topBorder} ${card.hoverBorder} bg-white p-5 transition-all hover:shadow-sm`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[#475569]">{card.label}</p>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-3xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs text-[#64748B]">{card.meta}</p>
            </Link>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                Students by department
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Active and historical enrollment distribution across academic units.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />
                Students
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0D9488]" />
                Teachers
              </span>
            </div>
          </div>
          <div className="mt-5 h-72 w-full">
            {deptChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#64748B]">
                No department enrollment data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={deptChartData}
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
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name: unknown) => [
                      String(value),
                      name === 'students' ? 'Students' : 'Teachers',
                    ]}
                    labelFormatter={(_label, payload) =>
                      payload?.[0]?.payload?.name ?? String(_label)
                    }
                  />
                  <Bar
                    dataKey="students"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                  <Bar
                    dataKey="teachers"
                    fill="#0D9488"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A]">
            Admission trend
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            New student registrations grouped by admission month.
          </p>
          <div className="mt-5 h-72 w-full">
            {trendData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#64748B]">
                No admission history recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trendData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="admissionsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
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
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [String(value), 'Admissions']}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    fill="url(#admissionsFill)"
                    activeDot={{ r: 5, fill: '#4F46E5', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom row: recent registrations + enrollment breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                Recent student registrations
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Latest admitted students from the database.
              </p>
            </div>
            <Link
              to="/students"
              className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
            >
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F1F5FA] text-xs font-semibold text-[#475569]">
                  <th className="px-6 py-3">Student</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Admitted</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {(stats?.recentStudents ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-[#64748B]">
                      No student records found. Add a student from the Students module.
                    </td>
                  </tr>
                ) : (
                  stats?.recentStudents.map((student) => (
                    <tr
                      key={student.id}
                      className="hover:bg-[#F5F8FF] transition-colors"
                    >
                      <td className="px-6 py-3">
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
                            <p className="font-medium text-[#0F172A] group-hover:text-[#1D4ED8] truncate">
                              {student.fullName}
                            </p>
                            <p className="font-mono text-xs text-[#64748B] tabular-nums">
                              {student.studentId}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[#0F172A] truncate max-w-[220px]">
                          {student.courseTitle}
                        </p>
                        <p className="text-xs text-[#64748B]">{student.departmentName}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                        {student.admissionDate}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <StatusText status={student.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="text-base font-semibold text-[#0B1F3A]">
              Enrollment status
            </h2>
            <div className="mt-4 space-y-3.5">
              {(stats?.statusBreakdown ?? []).length === 0 ? (
                <p className="text-sm text-[#64748B]">No status breakdown available.</p>
              ) : (
                stats?.statusBreakdown.map((item) => {
                  const pct = Math.round((item.count / totalForStatus) * 100);
                  return (
                    <div key={item.status}>
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-[#334155]">
                          {statusLabelMap[item.status] ?? item.status}
                        </span>
                        <span className="font-mono text-[#0F172A] tabular-nums">
                          {item.count} · {pct}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${statusBarColorMap[item.status] ?? 'bg-[#475569]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                Top courses
              </h2>
              <Link
                to="/courses"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                All courses
              </Link>
            </div>
            <div className="mt-4 divide-y divide-[#E2E8F0]">
              {(stats?.topCourses ?? []).length === 0 ? (
                <p className="text-sm text-[#64748B] py-2">No courses available.</p>
              ) : (
                stats?.topCourses.map((course) => (
                  <div
                    key={course.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#0F172A] truncate">
                        {course.title}
                      </p>
                      <p
                        className={`font-mono text-xs font-medium ${deptCodeColorMap[course.departmentCode] ?? 'text-[#64748B]'}`}
                      >
                        {course.code} · {course.departmentCode}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {course.studentCount}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
