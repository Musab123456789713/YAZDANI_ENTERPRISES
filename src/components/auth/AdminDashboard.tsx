import { useEffect, useState } from 'react';
import UsersAccessPanel from '@/components/auth/UsersAccessPanel';
import Icon from '@/components/ui/Icon';
import { getAuthenticatedUser, signOut, type AuthUser } from '@/lib/auth';

const MANAGEMENT_SECTIONS = [
  {
    title: 'Societies',
    description: 'Curate master-planned corridors and plot availability.',
    icon: 'apartment',
  },
  {
    title: 'Properties',
    description: 'Review, publish, and verify individual plot listings.',
    icon: 'domain',
  },
  {
    title: 'Inquiries',
    description: 'Track buyer requests and WhatsApp follow-ups.',
    icon: 'inventory_2',
  },
];

export default function AdminDashboard() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    getAuthenticatedUser()
      .then((response) => {
        if (!active) return;
        setUser(response.user);
        setChecking(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        const message = caught instanceof Error ? caught.message : '';
        if (message === 'Unauthorized') {
          window.location.replace('/admin/login');
          return;
        }
        setError(message || 'Unable to load your session.');
        setChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut();
    } catch {
      // Clear the client session regardless so the user is never stuck.
    }
    window.location.replace('/admin/login');
  }

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0B0B0B] text-[#C9B98F]">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#D4AF37]/25 border-t-[#E5C158]" />
        <p className="font-label-md text-[12px] uppercase tracking-[0.18em]">Verifying session…</p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0B0B0B] px-4 text-center text-[#F5F1E8]">
        <Icon name="lock" className="text-[40px] text-[#E5C158]" />
        <h1 className="font-headline-sm text-[24px] font-semibold">Admin access unavailable</h1>
        <p className="font-body-sm text-[14px] text-[#B9B0A0]">{error || 'Please sign in again.'}</p>
        <a
          href="/admin/login"
          className="mt-2 rounded-lg bg-[#D4AF37] px-5 py-3 font-label-md text-[12px] font-bold uppercase tracking-[0.08em] text-[#2A2100] hover:bg-[#E5C158]"
        >
          Back to Sign In
        </a>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0B0B0B] text-[#F5F1E8]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_-10%,rgba(212,175,55,0.12),transparent_50%)]" />

      <header className="relative z-10 border-b border-[#D4AF37]/15 bg-[#141414]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#0B0B0B] text-[#E5C158]">
              <Icon name="account_balance" className="text-[20px]" />
            </span>
            <span className="font-headline-sm text-[15px] font-bold uppercase tracking-[0.08em]">
              Yazdani Enterprises
            </span>
          </a>

          <div className="flex items-center gap-3">
            <div className="hidden flex-col items-end sm:flex">
              <span className="font-title-md text-[14px] font-semibold">{user.full_name}</span>
              <span className="font-body-sm text-[12px] text-[#B9B0A0]">{user.email}</span>
            </div>
            <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#E5C158]">
              {user.role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex h-10 items-center gap-2 rounded-lg border border-[#D4AF37]/30 px-3 font-label-md text-[12px] uppercase tracking-[0.06em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10 disabled:opacity-60"
            >
              <Icon name="logout" className="text-[18px]" />
              {loggingOut ? 'Logging out…' : 'Logout'}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <section className="rounded-2xl border border-[#D4AF37]/25 bg-[#141414] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:p-8">
          <span className="font-label-kicker text-[10px] tracking-[0.2em] text-[#E5C158]">ADMIN DASHBOARD</span>
          <h1 className="mt-2 font-headline-sm text-[28px] font-semibold text-[#F5F1E8]">
            Assalam o Alaikum, {user.full_name.split(' ')[0]}
          </h1>
          <p className="mt-2 max-w-xl font-body-sm text-[14px] leading-relaxed text-[#B9B0A0]">
            Your management desk is ready. The sections below will host full CRUD tools for the site content in the next
            step.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0B0B0B] p-4">
              <span className="font-label-kicker text-[10px] tracking-[0.16em] text-[#B9B0A0]">NAME</span>
              <p className="mt-1 font-title-md text-[15px] font-semibold">{user.full_name}</p>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0B0B0B] p-4">
              <span className="font-label-kicker text-[10px] tracking-[0.16em] text-[#B9B0A0]">EMAIL</span>
              <p className="mt-1 break-all font-title-md text-[15px] font-semibold">{user.email}</p>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0B0B0B] p-4">
              <span className="font-label-kicker text-[10px] tracking-[0.16em] text-[#B9B0A0]">ROLE</span>
              <p className="mt-1 font-title-md text-[15px] font-semibold capitalize">{user.role}</p>
            </div>
          </div>
        </section>

        {user.role === 'admin' ? (
          <UsersAccessPanel currentUserId={user.id} />
        ) : (
          <section className="mt-6 rounded-2xl border border-[#D4AF37]/20 bg-[#141414] p-6">
            <h2 className="font-title-md text-[16px] font-semibold text-[#F5F1E8]">Users &amp; Access</h2>
            <p className="mt-2 font-body-sm text-[13px] text-[#B9B0A0]">
              Admin access is required to manage users and roles.
            </p>
          </section>
        )}

        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          {MANAGEMENT_SECTIONS.map((section) => (
            <article
              key={section.title}
              className="rounded-2xl border border-[#D4AF37]/20 bg-[#141414] p-5 transition-colors hover:border-[#D4AF37]/45"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4AF37]/10 text-[#E5C158]">
                <Icon name={section.icon} className="text-[22px]" />
              </span>
              <h2 className="mt-4 font-title-md text-[16px] font-semibold">{section.title}</h2>
              <p className="mt-1 font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">{section.description}</p>
              <span className="mt-4 inline-block font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#D4AF37]">
                Coming next
              </span>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
