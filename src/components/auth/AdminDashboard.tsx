import { useEffect, useState } from 'react';
import PropertiesManager from '@/components/auth/PropertiesManager';
import SocietiesManager from '@/components/auth/SocietiesManager';
import UsersAccessPanel from '@/components/auth/UsersAccessPanel';
import Icon from '@/components/ui/Icon';
import { getAdminUsers, signOut, type AuthUser } from '@/lib/auth';
import { getAdminProperties } from '@/lib/properties';
import { getAdminSocieties } from '@/lib/societies';

type AdminSection = 'properties' | 'societies' | 'users';

interface SectionCounts {
  properties: number | null;
  societies: number | null;
  users: number | null;
}

const SECTION_ORDER: AdminSection[] = ['properties', 'societies', 'users'];

const SECTION_TITLES: Record<AdminSection, string> = {
  properties: 'Properties',
  societies: 'Societies & Corridors',
  users: 'Users & Access',
};

const SECTION_SHORT_TITLES: Record<AdminSection, string> = {
  properties: 'Properties',
  societies: 'Societies',
  users: 'Users',
};

const SECTION_CARDS: {
  id: AdminSection;
  icon: string;
  title: string;
  description: string;
  countLabel: (counts: SectionCounts) => string;
}[] = [
  {
    id: 'properties',
    icon: 'apartment',
    title: 'Properties',
    description: 'Manage individual plot listings, pricing, verification, and Cloudinary photos',
    countLabel: (counts) => (counts.properties === null ? '— Listings' : `${counts.properties} Listings`),
  },
  {
    id: 'societies',
    icon: 'account_balance',
    title: 'Societies & Corridors',
    description: 'Curate Premier Growth Corridors, detail views, and Quick Finder options',
    countLabel: (counts) => (counts.societies === null ? '— Active' : `${counts.societies} Active`),
  },
  {
    id: 'users',
    icon: 'group',
    title: 'Users & Access',
    description: 'Promote, demote, disable, or remove accounts during handover',
    countLabel: (counts) => (counts.users === null ? '— Accounts' : `${counts.users} Accounts`),
  },
];

export default function AdminDashboard({ user }: { user: AuthUser }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSection | null>(null);
  const [counts, setCounts] = useState<SectionCounts>({ properties: null, societies: null, users: null });

  useEffect(() => {
    if (activeSection !== null) return;
    let active = true;

    void Promise.allSettled([getAdminProperties(), getAdminSocieties(), getAdminUsers()]).then(
      ([propertiesResult, societiesResult, usersResult]) => {
        if (!active) return;
        setCounts({
          properties: propertiesResult.status === 'fulfilled' ? propertiesResult.value.length : null,
          societies:
            societiesResult.status === 'fulfilled'
              ? societiesResult.value.filter((society) => society.is_active === 1).length
              : null,
          users: usersResult.status === 'fulfilled' ? usersResult.value.length : null,
        });
      },
    );

    return () => {
      active = false;
    };
  }, [activeSection]);

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openSection(section: AdminSection) {
    setActiveSection(section);
    scrollToTop();
  }

  function backToDashboard() {
    setActiveSection(null);
    scrollToTop();
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut();
    } catch {
      // Clear the client session regardless so the user is never stuck.
    }
    window.location.replace('/login');
  }

  return (
    <div className="relative min-h-screen bg-[#0B0B0C] text-[#F5F1E8]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_-10%,rgba(212,175,55,0.12),transparent_50%)]" />

      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/15 bg-[#141416]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#0B0B0C] text-[#E5C158]">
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

      <main className="relative z-10 mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        {activeSection === null ? (
          <>
            <section className="rounded-2xl border border-[#D4AF37]/25 bg-[#141416] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:p-8">
              <span className="font-label-kicker text-[10px] tracking-[0.2em] text-[#E5C158]">ADMIN DASHBOARD</span>
              <h1 className="mt-2 font-headline-sm text-[28px] font-semibold text-[#F5F1E8]">
                Assalam o Alaikum, {user.full_name.split(' ')[0]}
              </h1>
              <p className="mt-2 max-w-xl font-body-sm text-[14px] leading-relaxed text-[#B9B0A0]">
                Your management desk is ready. Choose a section below to curate growth corridors, manage access, and keep
                verified inventory in sync.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0B0B0C] p-4">
                  <span className="font-label-kicker text-[10px] tracking-[0.16em] text-[#B9B0A0]">NAME</span>
                  <p className="mt-1 font-title-md text-[15px] font-semibold">{user.full_name}</p>
                </div>
                <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0B0B0C] p-4">
                  <span className="font-label-kicker text-[10px] tracking-[0.16em] text-[#B9B0A0]">EMAIL</span>
                  <p className="mt-1 break-all font-title-md text-[15px] font-semibold">{user.email}</p>
                </div>
                <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0B0B0C] p-4">
                  <span className="font-label-kicker text-[10px] tracking-[0.16em] text-[#B9B0A0]">ROLE</span>
                  <p className="mt-1 font-title-md text-[15px] font-semibold capitalize">{user.role}</p>
                </div>
              </div>
            </section>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {SECTION_CARDS.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => openSection(section.id)}
                  className="group flex min-h-[190px] flex-col rounded-2xl border border-[#D4AF37]/20 bg-[#141416] p-5 text-left shadow-[0_18px_60px_rgba(0,0,0,0.35)] transition-colors hover:border-[#D4AF37]/55 hover:bg-[#19191A] sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/25 bg-[#D4AF37]/10 text-[#E5C158]">
                      <Icon name={section.icon} className="text-[24px]" />
                    </span>
                    <span className="rounded-full border border-[#D4AF37]/25 bg-[#0B0B0C] px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#E5C158]">
                      {section.countLabel(counts)}
                    </span>
                  </div>
                  <h2 className="mt-4 font-title-lg text-[17px] font-semibold text-[#F5F1E8]">{section.title}</h2>
                  <p className="mt-1.5 font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">{section.description}</p>
                  <span className="mt-auto flex items-center gap-1.5 pt-5 font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#D4AF37] transition-colors group-hover:text-[#E5C158]">
                    Open Section <span aria-hidden="true">→</span>
                  </span>
                </button>
              ))}

              <article
                aria-disabled="true"
                className="flex min-h-[190px] cursor-not-allowed flex-col rounded-2xl border border-[#D4AF37]/10 bg-[#111112] p-5 opacity-70 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/15 bg-[#D4AF37]/5 text-[#8E846F]">
                    <Icon name="inventory_2" className="text-[24px]" />
                  </span>
                  <span className="rounded-full border border-[#D4AF37]/20 bg-[#0B0B0C] px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#8E846F]">
                    Coming Next
                  </span>
                </div>
                <h2 className="mt-4 font-title-lg text-[17px] font-semibold text-[#C9B98F]">Inquiries</h2>
                <p className="mt-1.5 font-body-sm text-[13px] leading-relaxed text-[#8E846F]">
                  Track buyer requests and WhatsApp follow-ups
                </p>
                <span className="mt-auto pt-5 font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#8E846F]">
                  Unavailable
                </span>
              </article>
            </div>
          </>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={backToDashboard}
                className="flex h-11 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 font-label-md text-[12px] font-bold uppercase tracking-[0.12em] text-[#0B0B0C] shadow-[0_8px_28px_rgba(212,175,55,0.22)] transition-colors hover:bg-[#E5C158]"
              >
                <span aria-hidden="true" className="text-[18px] leading-none">←</span>
                Back to Dashboard
              </button>

              <nav
                aria-label="Admin sections"
                className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#D4AF37]/20 bg-[#141416] px-2.5 py-1.5"
              >
                <button
                  type="button"
                  onClick={backToDashboard}
                  className="rounded-full px-2 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#B9B0A0] transition-colors hover:text-[#E5C158]"
                >
                  Dashboard
                </button>
                <span aria-hidden="true" className="font-body-sm text-[12px] text-[#6E675C]">/</span>
                <span className="px-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#E5C158]">
                  {SECTION_TITLES[activeSection]}
                </span>
                <span aria-hidden="true" className="mx-1 h-3 w-px bg-[#D4AF37]/20" />
                {SECTION_ORDER.map((section) => (
                  <button
                    key={section}
                    type="button"
                    onClick={() => openSection(section)}
                    aria-current={activeSection === section ? 'page' : undefined}
                    className={`rounded-full border px-2.5 py-1 font-label-kicker text-[10px] uppercase tracking-[0.1em] transition-colors ${
                      activeSection === section
                        ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#E5C158]'
                        : 'border-transparent text-[#B9B0A0] hover:border-[#D4AF37]/25 hover:text-[#E5C158]'
                    }`}
                  >
                    {SECTION_SHORT_TITLES[section]}
                  </button>
                ))}
              </nav>
            </div>

            {activeSection === 'properties' ? <PropertiesManager /> : null}
            {activeSection === 'societies' ? <SocietiesManager /> : null}
            {activeSection === 'users' ? <UsersAccessPanel currentUserId={user.id} /> : null}

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={backToDashboard}
                className="flex h-10 items-center gap-2 rounded-lg border border-[#D4AF37]/35 bg-[#141416] px-4 font-label-md text-[12px] uppercase tracking-[0.1em] text-[#E5C158] transition-colors hover:border-[#D4AF37]/70 hover:bg-[#D4AF37]/10"
              >
                <span aria-hidden="true" className="text-[17px] leading-none">←</span>
                Back to Dashboard
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
