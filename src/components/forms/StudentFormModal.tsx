import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { extractApiError, studentApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { Course, Department, Gender, Student, StudentStatus } from '../../types';

interface StudentFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  departments: Department[];
  courses: Course[];
  student?: Student | null;
}

interface FormState {
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender;
  dateOfBirth: string;
  address: string;
  departmentId: string;
  courseId: string;
  admissionDate: string;
  status: StudentStatus;
  guardianName: string;
  guardianPhone: string;
  avatarUrl: string;
}

const emptyForm = (departments: Department[], courses: Course[]): FormState => {
  const defaultDept = departments[0]?.id ? String(departments[0].id) : '';
  const defaultCourse = courses.find((c) => String(c.departmentId) === defaultDept)?.id;
  return {
    studentId: '',
    fullName: '',
    email: '',
    phone: '',
    gender: 'Male',
    dateOfBirth: '2004-05-15',
    address: '',
    departmentId: defaultDept,
    courseId: defaultCourse ? String(defaultCourse) : '',
    admissionDate: new Date().toISOString().slice(0, 10),
    status: 'active',
    guardianName: '',
    guardianPhone: '',
    avatarUrl: '',
  };
};

export function StudentFormModal({
  open,
  onClose,
  onSaved,
  departments,
  courses,
  student,
}: StudentFormModalProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState<FormState>(() => emptyForm(departments, courses));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (student) {
      setForm({
        studentId: student.studentId,
        fullName: student.fullName,
        email: student.email,
        phone: student.phone,
        gender: student.gender,
        dateOfBirth: student.dateOfBirth,
        address: student.address,
        departmentId: String(student.departmentId),
        courseId: String(student.courseId),
        admissionDate: student.admissionDate,
        status: student.status,
        guardianName: student.guardianName ?? '',
        guardianPhone: student.guardianPhone ?? '',
        avatarUrl: student.avatarUrl ?? '',
      });
    } else {
      setForm(emptyForm(departments, courses));
    }
  }, [open, student, departments, courses]);

  const filteredCourses = courses.filter(
    (course) => !form.departmentId || String(course.departmentId) === form.departmentId,
  );

  const handleDepartmentChange = (departmentId: string) => {
    const matching = courses.filter((c) => String(c.departmentId) === departmentId);
    setForm((prev) => ({
      ...prev,
      departmentId,
      courseId: matching.some((c) => String(c.id) === prev.courseId)
        ? prev.courseId
        : matching[0]
          ? String(matching[0].id)
          : '',
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.departmentId || !form.courseId) {
      setFormError('Please select both a department and an assigned course.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        departmentId: Number(form.departmentId),
        courseId: Number(form.courseId),
      };

      if (student) {
        const res = await studentApi.update(student.id, payload);
        showToast(res.message || 'Student updated successfully.');
      } else {
        const res = await studentApi.create(payload);
        showToast(res.message || 'Student added successfully.');
      }
      onSaved();
      onClose();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save student record.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/15 transition-colors';
  const labelClass = 'block text-xs font-semibold text-[#334155]';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={student ? 'Edit student record' : 'Add new student'}
      subtitle={
        student
          ? `Updating profile for ${student.studentId}`
          : 'Create an enrolled student record linked to a department and course.'
      }
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="st-id" className={labelClass}>
              Student ID *
            </label>
            <input
              id="st-id"
              required
              placeholder="e.g. STU-2026-019"
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className={`${inputClass} font-mono uppercase`}
            />
          </div>

          <div>
            <label htmlFor="st-name" className={labelClass}>
              Full name *
            </label>
            <input
              id="st-name"
              required
              placeholder="e.g. Rohan Mehta"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="st-email" className={labelClass}>
              Email address *
            </label>
            <input
              id="st-email"
              type="email"
              required
              placeholder="student@northgate.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="st-phone" className={labelClass}>
              Phone number *
            </label>
            <input
              id="st-phone"
              type="tel"
              required
              placeholder="+1 555-0148"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="st-gender" className={labelClass}>
              Gender *
            </label>
            <select
              id="st-gender"
              required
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
            <label htmlFor="st-dob" className={labelClass}>
              Date of birth *
            </label>
            <input
              id="st-dob"
              type="date"
              required
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="st-dept" className={labelClass}>
              Department *
            </label>
            <select
              id="st-dept"
              required
              value={form.departmentId}
              onChange={(e) => handleDepartmentChange(e.target.value)}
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
            <label htmlFor="st-course" className={labelClass}>
              Course / program *
            </label>
            <select
              id="st-course"
              required
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              className={inputClass}
            >
              <option value="">
                {filteredCourses.length === 0 ? 'No courses in department' : 'Select course'}
              </option>
              {filteredCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="st-admission" className={labelClass}>
              Admission date *
            </label>
            <input
              id="st-admission"
              type="date"
              required
              value={form.admissionDate}
              onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="st-status" className={labelClass}>
              Enrollment status *
            </label>
            <select
              id="st-status"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as StudentStatus })
              }
              className={inputClass}
            >
              <option value="active">Active</option>
              <option value="on_leave">On leave</option>
              <option value="graduated">Graduated</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-address" className={labelClass}>
              Residential address *
            </label>
            <input
              id="st-address"
              required
              placeholder="Street address, city, postal code"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="st-guardian" className={labelClass}>
              Guardian name (optional)
            </label>
            <input
              id="st-guardian"
              placeholder="Parent or emergency contact"
              value={form.guardianName}
              onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="st-guardian-phone" className={labelClass}>
              Guardian phone (optional)
            </label>
            <input
              id="st-guardian-phone"
              type="tel"
              placeholder="+1 555-0190"
              value={form.guardianPhone}
              onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="st-avatar" className={labelClass}>
              Profile image URL (optional)
            </label>
            <input
              id="st-avatar"
              placeholder="https://example.com/photo.jpg"
              value={form.avatarUrl}
              onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#0B1F3A] px-5 py-2 text-sm font-medium text-white hover:bg-[#132D52] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {submitting
              ? student
                ? 'Saving changes...'
                : 'Creating student...'
              : student
                ? 'Save changes'
                : 'Add student'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
