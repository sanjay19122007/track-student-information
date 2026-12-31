import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, ShieldCheck } from 'lucide-react';
import { adminApi, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusText } from '../components/ui/StatusText';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type { AdminRole, AdminStatus, AdminUser } from '../types';

const roleLabels: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrator',
  registrar: 'Registrar',
};

export function AdminsPage() {
  const { admin: currentAdmin } = useAuth();
  const { showToast } = useToast();

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('registrar');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canManage =
    currentAdmin?.role === 'super_admin' || currentAdmin?.role === 'admin';
  const canDelete = currentAdmin?.role === 'super_admin';

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.list();
      setAdmins(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load administrators.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await adminApi.create({
        fullName,
        email,
        role,
        password: password || undefined,
      });
      showToast(res.message || 'Authorized administrator registered.');
      setModalOpen(false);
      setFullName('');
      setEmail('');
      setRole('registrar');
      setPassword('');
      loadAdmins();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to register administrator.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (id: number, nextRole: AdminRole) => {
    try {
      await adminApi.update(id, { role: nextRole });
      showToast('Administrator role updated.');
      loadAdmins();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update role.'), 'error');
    }
  };

  const handleStatusChange = async (id: number, nextStatus: AdminStatus) => {
    try {
      await adminApi.update(id, { status: nextStatus });
      showToast('Administrator status updated.');
      loadAdmins();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to update status.'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.remove(deleteTarget.id);
      showToast('Administrator account removed.');
      setDeleteTarget(null);
      loadAdmins();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to remove administrator.'), 'error');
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
            Administrators
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Register authorized administrator accounts, assign roles, and manage access.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] shadow-sm shadow-[#1D4ED8]/20 transition-colors whitespace-nowrap shrink-0 w-fit"
          >
            <Plus className="h-4 w-4" />
            Register admin
          </button>
        )}
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
        {error && (
          <div className="border-b border-[#DC2626]/20 bg-[#FEF2F2] px-5 py-3 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F1F5FA] text-xs font-semibold text-[#475569]">
                <th className="px-5 py-3">Administrator</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last sign-in</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={5} className="px-5 py-4">
                      <div className="h-5 w-full animate-pulse rounded bg-[#F1F5F9]" />
                    </td>
                  </tr>
                ))
              ) : (
                admins.map((item) => {
                  const isSelf = currentAdmin?.id === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-[#F5F8FF] transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                            <ShieldCheck className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-[#0F172A]">
                              {item.fullName}
                              {isSelf && (
                                <span className="ml-2 text-xs font-normal text-[#64748B]">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#64748B]">{item.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {canManage && !isSelf ? (
                          <select
                            aria-label={`Role for ${item.fullName}`}
                            value={item.role}
                            onChange={(e) =>
                              handleRoleChange(item.id, e.target.value as AdminRole)
                            }
                            className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] focus:border-[#1E40AF] focus:outline-none"
                          >
                            <option value="super_admin">Super Admin</option>
                            <option value="admin">Administrator</option>
                            <option value="registrar">Registrar</option>
                          </select>
                        ) : (
                          <span className="text-xs font-medium text-[#334155]">
                            {roleLabels[item.role]}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {canManage && !isSelf ? (
                          <select
                            aria-label={`Status for ${item.fullName}`}
                            value={item.status}
                            onChange={(e) =>
                              handleStatusChange(item.id, e.target.value as AdminStatus)
                            }
                            className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] focus:border-[#1E40AF] focus:outline-none"
                          >
                            <option value="active">Active</option>
                            <option value="invited">Invited</option>
                            <option value="disabled">Disabled</option>
                          </select>
                        ) : (
                          <StatusText status={item.status} />
                        )}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                        {item.lastLoginAt
                          ? new Date(item.lastLoginAt).toLocaleString('en-US', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : 'Pending first sign-in'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {canDelete && !isSelf ? (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Remove ${item.fullName}`}
                            className="rounded-md p-1.5 text-[#475569] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register authorized administrator"
        subtitle="Pre-authorize an administrator email to join the portal on sign-in."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="a-name" className={labelClass}>
              Full name *
            </label>
            <input
              id="a-name"
              required
              placeholder="Sarah Patel"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="a-email" className={labelClass}>
              Authorized Google email *
            </label>
            <input
              id="a-email"
              type="email"
              required
              placeholder="registrar@northgate.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="a-role" className={labelClass}>
              Assigned role *
            </label>
            <select
              id="a-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className={inputClass}
            >
              <option value="registrar">Registrar</option>
              <option value="admin">Administrator</option>
              {currentAdmin?.role === 'super_admin' && (
                <option value="super_admin">Super Admin</option>
              )}
            </select>
          </div>

          <div>
            <label htmlFor="a-pass" className={labelClass}>
              Backup password hash (optional)
            </label>
            <input
              id="a-pass"
              type="password"
              minLength={8}
              placeholder="Minimum 8 characters (stored hashed)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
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
              {submitting ? 'Registering...' : 'Register admin'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove administrator"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.fullName} (${deleteTarget.email}) from authorized administrators?`
            : ''
        }
        confirmLabel="Remove account"
        loading={deleting}
      />
    </div>
  );
}
