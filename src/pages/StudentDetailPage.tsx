import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  BookOpen,
  Building2,
  Pencil,
  Trash2,
  Printer,
  User,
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
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StudentFormModal } from '../components/forms/StudentFormModal';
import type { Course, Department, Student } from '../types';

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [student, setStudent] = useState<Student | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadStudent = useCallback(async () => {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      setError('Invalid student ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [record, depts, crs] = await Promise.all([
        studentApi.getById(numericId),
        departmentApi.list(),
        courseApi.list(),
      ]);
      setStudent(record);
      setDepartments(depts);
      setCourses(crs);
    } catch (err) {
      setError(extractApiError(err, 'Student profile could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadStudent();
  }, [loadStudent]);

  const handleDelete = async () => {
    if (!student) return;
    setDeleting(true);
    try {
      await studentApi.remove(student.id);
      showToast('Student record deleted.');
      navigate('/students');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete student record.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-40 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="h-64 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center">
        <p className="text-sm font-medium text-[#991B1B]">
          {error || 'Student record not found.'}
        </p>
        <Link
          to="/students"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white hover:bg-[#132D52]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to students
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/students"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0B1F3A] w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to students
        </Link>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] shadow-sm shadow-[#1D4ED8]/20 whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4" />
            Edit profile
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#DC2626]/30 bg-white px-3.5 py-2 text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Profile Header */}
      <div className="rounded-xl border border-[#E2E8F0] border-t-2 border-t-[#2563EB] bg-gradient-to-r from-[#EFF6FF]/60 via-white to-white p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={student.fullName} src={student.avatarUrl} size="xl" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-[#0B1F3A]">
                {student.fullName}
              </h1>
              <StatusText status={student.status} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-[#475569]">
              <span className="font-mono font-medium text-[#1D4ED8] tabular-nums">
                {student.studentId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{student.courseTitle}</span>
              <span aria-hidden="true">·</span>
              <span>{student.departmentName}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Personal & contact information
          </h2>
          <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 text-sm">
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <Mail className="h-3.5 w-3.5" />
                Email address
              </dt>
              <dd className="mt-1 text-[#0F172A] break-all">{student.email}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <Phone className="h-3.5 w-3.5" />
                Phone number
              </dt>
              <dd className="mt-1 font-mono text-[#0F172A] tabular-nums">{student.phone}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <User className="h-3.5 w-3.5" />
                Gender
              </dt>
              <dd className="mt-1 text-[#0F172A]">{student.gender}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <Calendar className="h-3.5 w-3.5" />
                Date of birth
              </dt>
              <dd className="mt-1 font-mono text-[#0F172A] tabular-nums">
                {student.dateOfBirth}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <MapPin className="h-3.5 w-3.5" />
                Residential address
              </dt>
              <dd className="mt-1 text-[#0F172A] leading-relaxed">{student.address}</dd>
            </div>
          </dl>

          <div className="mt-7 border-t border-[#E2E8F0] pt-6">
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Emergency / guardian contact
            </h3>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs font-semibold text-[#64748B]">Guardian name</dt>
                <dd className="mt-1 text-[#0F172A]">
                  {student.guardianName || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#64748B]">Guardian phone</dt>
                <dd className="mt-1 font-mono text-[#0F172A] tabular-nums">
                  {student.guardianPhone || 'Not provided'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Academic enrollment
          </h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] pb-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <Building2 className="h-3.5 w-3.5" />
                Department
              </dt>
              <dd className="text-right font-medium text-[#0F172A]">
                {student.departmentName}
                <span className="block font-mono text-xs text-[#64748B]">
                  {student.departmentCode}
                </span>
              </dd>
            </div>

            <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] pb-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <BookOpen className="h-3.5 w-3.5" />
                Course
              </dt>
              <dd className="text-right font-medium text-[#0F172A]">
                {student.courseTitle}
                <span className="block font-mono text-xs text-[#64748B]">
                  {student.courseCode}
                  {student.courseLevel ? ` · ${student.courseLevel}` : ''}
                </span>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 border-b border-[#F1F5F9] pb-3.5">
              <dt className="text-xs font-semibold text-[#64748B]">Program duration</dt>
              <dd className="text-[#0F172A]">{student.courseDuration || '—'}</dd>
            </div>

            <div className="flex items-center justify-between gap-4 border-b border-[#F1F5F9] pb-3.5">
              <dt className="text-xs font-semibold text-[#64748B]">Total credits</dt>
              <dd className="font-mono text-[#0F172A] tabular-nums">
                {student.courseCredits ?? '—'}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 border-b border-[#F1F5F9] pb-3.5">
              <dt className="text-xs font-semibold text-[#64748B]">Admission date</dt>
              <dd className="font-mono text-[#0F172A] tabular-nums">
                {student.admissionDate}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-xs font-semibold text-[#64748B]">Department chair</dt>
              <dd className="text-[#0F172A]">{student.departmentHead || 'Unassigned'}</dd>
            </div>
          </dl>
        </div>
      </div>

      <StudentFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={loadStudent}
        departments={departments}
        courses={courses}
        student={student}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete student record"
        description={`Permanently delete ${student.fullName} (${student.studentId})? This action cannot be undone.`}
        loading={deleting}
      />
    </div>
  );
}
