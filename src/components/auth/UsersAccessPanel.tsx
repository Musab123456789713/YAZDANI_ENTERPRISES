import { useCallback, useEffect, useState } from 'react';
import Icon from '@/components/ui/Icon';
import { deleteAdminUser, getAdminUsers, updateAdminUser, type ManagedUser } from '@/lib/auth';

type Feedback = { tone: 'success' | 'error'; message: string };

interface UsersAccessPanelProps {
  currentUserId: number;
}

function formatDate(value: string): string {
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function UsersAccessPanel({ currentUserId }: UsersAccessPanelProps) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setUsers(await getAdminUsers());
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const activeAdminCount = users.filter((user) => user.role === 'admin' && user.is_active === 1).length;

  async function withBusy(userId: number, action: () => Promise<void>) {
    if (busyIds.includes(userId)) return;
    setBusyIds((current) => [...current, userId]);
    setFeedback(null);

    try {
      await action();
    } catch (caught) {
      setFeedback({
        tone: 'error',
        message: caught instanceof Error ? caught.message : 'Unable to update this account.',
      });
    } finally {
      setBusyIds((current) => current.filter((id) => id !== userId));
    }
  }

  async function handleRoleChange(user: ManagedUser, role: 'admin' | 'editor') {
    await withBusy(user.id, async () => {
      const updated = await updateAdminUser(user.id, { role });
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback({
        tone: 'success',
        message: `${updated.full_name} is now ${updated.role === 'admin' ? 'an Admin' : 'an Editor'}.`,
      });
    });
  }

  async function handleToggleActive(user: ManagedUser) {
    await withBusy(user.id, async () => {
      const updated = await updateAdminUser(user.id, { is_active: user.is_active === 1 ? 0 : 1 });
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback({
        tone: 'success',
        message: `${updated.full_name} is now ${updated.is_active === 1 ? 'active' : 'disabled'}.`,
      });
    });
  }

  async function handleRemove(user: ManagedUser) {
    if (!window.confirm(`Remove ${user.full_name}? This cannot be undone.`)) return;

    await withBusy(user.id, async () => {
      await deleteAdminUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setFeedback({ tone: 'success', message: `${user.full_name} was removed.` });

      if (user.id === currentUserId) {
        window.setTimeout(() => window.location.replace('/admin/login'), 1200);
      }
    });
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#D4AF37]/25 bg-[#141414] p-5 shadow-[0_20px_70px_rgba(0,0,0,0.45)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="font-label-kicker text-[10px] tracking-[0.2em] text-[#E5C158]">ACCESS CONTROL</span>
          <h2 className="mt-1 font-headline-sm text-[22px] font-semibold text-[#F5F1E8]">Users &amp; Access</h2>
          <p className="mt-1 font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">
            Promote, demote, disable, or remove accounts during client handover.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadUsers()}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10"
        >
          <Icon name="refresh" className="text-[17px]" />
          Refresh
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`mt-4 flex items-center gap-2 rounded-lg border px-3 py-2.5 font-body-sm text-[13px] ${
            feedback.tone === 'success'
              ? 'border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5C158]'
              : 'border-[#FF8A80]/30 bg-[#FF8A80]/10 text-[#FFB4AB]'
          }`}
        >
          <Icon name={feedback.tone === 'success' ? 'check_circle' : 'error_outline'} className="text-[18px]" />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-lg border border-[#FF8A80]/30 bg-[#FF8A80]/10 px-3 py-2.5 font-body-sm text-[13px] text-[#FFB4AB]"
        >
          <Icon name="error_outline" className="text-[18px]" />
          <span>{loadError}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-5 flex items-center gap-2 font-body-sm text-[13px] text-[#B9B0A0]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D4AF37]/25 border-t-[#E5C158]" />
          Loading accounts…
        </div>
      ) : users.length === 0 ? (
        <p className="mt-5 font-body-sm text-[13px] text-[#B9B0A0]">No accounts found.</p>
      ) : (
        <div className="mt-5 flex flex-col gap-3">
          {users.map((user) => {
            const isBusy = busyIds.includes(user.id);
            const isLastActiveAdmin = user.role === 'admin' && user.is_active === 1 && activeAdminCount <= 1;

            return (
              <article
                key={user.id}
                className="flex flex-col gap-4 rounded-xl border border-[#D4AF37]/15 bg-[#0B0B0B] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-title-md text-[15px] font-semibold text-[#F5F1E8]">{user.full_name}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-label-kicker text-[9px] uppercase tracking-[0.12em] ${
                        user.role === 'admin'
                          ? 'border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#E5C158]'
                          : 'border-[#C9B98F]/25 bg-[#C9B98F]/10 text-[#C9B98F]'
                      }`}
                    >
                      {user.role === 'admin' ? 'Admin' : 'Editor'}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-label-kicker text-[9px] uppercase tracking-[0.12em] ${
                        user.is_active === 1
                          ? 'border-[#7FA97A]/35 bg-[#7FA97A]/10 text-[#A8D6A1]'
                          : 'border-[#FF8A80]/30 bg-[#FF8A80]/10 text-[#FFB4AB]'
                      }`}
                    >
                      {user.is_active === 1 ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="mt-1 break-all font-body-sm text-[12px] text-[#B9B0A0]">{user.email}</p>
                  <p className="mt-1 font-body-sm text-[11px] text-[#7E7668]">Joined {formatDate(user.created_at)}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`role-${user.id}`}>
                    Role for {user.full_name}
                  </label>
                  <select
                    id={`role-${user.id}`}
                    value={user.role === 'admin' ? 'admin' : 'editor'}
                    disabled={isBusy || isLastActiveAdmin}
                    onChange={(event) => void handleRoleChange(user, event.target.value as 'admin' | 'editor')}
                    className="h-9 rounded-lg border border-[#D4AF37]/25 bg-[#141414] px-2 font-label-md text-[12px] text-[#F5F1E8] outline-none focus:border-[#E5C158] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <option value="admin">Admin</option>
                    <option value="editor">Editor</option>
                  </select>
                  <button
                    type="button"
                    disabled={isBusy || isLastActiveAdmin}
                    onClick={() => void handleToggleActive(user)}
                    aria-label={`${user.is_active === 1 ? 'Disable' : 'Activate'} ${user.full_name}`}
                    className="h-9 rounded-lg border border-[#D4AF37]/25 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {user.is_active === 1 ? 'Disable' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || isLastActiveAdmin}
                    onClick={() => void handleRemove(user)}
                    aria-label={`Remove ${user.full_name}`}
                    title={isLastActiveAdmin ? 'At least one active admin must remain' : undefined}
                    className="h-9 rounded-lg border border-[#FF8A80]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#FFB4AB] transition-colors hover:bg-[#FF8A80]/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
