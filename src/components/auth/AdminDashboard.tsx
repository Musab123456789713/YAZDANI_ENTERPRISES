import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Compass,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import InquiriesManager from '@/components/auth/InquiriesManager';
import PropertiesManager from '@/components/auth/PropertiesManager';
import SocietiesManager from '@/components/auth/SocietiesManager';
import UsersAccessPanel from '@/components/auth/UsersAccessPanel';
import { getAdminUsers, signOut, type AuthUser, type ManagedUser } from '@/lib/auth';
import { getAdminInquiries, type Inquiry } from '@/lib/inquiries';
import { getAdminProperties, type Property, type PropertyStatus } from '@/lib/properties';
import { getAdminSocieties, type Society } from '@/lib/societies';

type AdminSection = 'dashboard' | 'properties' | 'societies' | 'users' | 'inquiries';

const NAV_ITEMS: { id: AdminSection; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'properties', label: 'Properties', icon: Building2 },
  { id: 'societies', label: 'Societies & Corridors', icon: Compass },
  { id: 'users', label: 'Users & Access', icon: Users },
  { id: 'inquiries', label: 'Inquiries', icon: Inbox },
];

const SECTION_TITLES: Record<AdminSection, string> = {
  dashboard: 'Admin Dashboard',
  properties: 'Properties',
  societies: 'Societies & Corridors',
  users: 'Users & Access',
  inquiries: 'Inquiries',
};

const STATUS_CLASSES: Record<PropertyStatus, string> = {
  Available: 'border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#F3D06B]',
  Reserved: 'border-amber-200/20 bg-amber-200/5 text-amber-100/70',
  Sold: 'border-white/10 bg-white/5 text-[#8E846F]',
};

export default function AdminDashboard({ user }: { user: AuthUser }) {
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [societies, setSocieties] = useState<Society[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [inquiriesLoading, setInquiriesLoading] = useState(true);
  const isDashboard = activeSection === 'dashboard';

  useEffect(() => {
    let active = true;

    void Promise.allSettled([getAdminProperties(), getAdminSocieties(), getAdminUsers()]).then(
      ([propertiesResult, societiesResult, usersResult]) => {
        if (!active) return;
        setProperties(propertiesResult.status === 'fulfilled' ? propertiesResult.value : []);
        setSocieties(societiesResult.status === 'fulfilled' ? societiesResult.value : []);
        setUsers(usersResult.status === 'fulfilled' ? usersResult.value : []);
        setDataLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isDashboard) return;
    let active = true;
    setInquiriesLoading(true);

    void getAdminInquiries()
      .then((value) => {
        if (active) setInquiries(value);
      })
      .catch(() => {
        if (active) setInquiries([]);
      })
      .finally(() => {
        if (active) setInquiriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isDashboard]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  function selectSection(section: AdminSection) {
    setActiveSection(section);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const availablePlots = properties.filter((property) => property.status === 'Available').length;
  const activeSocieties = societies.filter((society) => society.is_active === 1).length;
  const openInquiries = inquiries.filter((inquiry) => inquiry.status !== 'Closed').length;
  const recentProperties = [...properties].sort((a, b) => b.id - a.id).slice(0, 3);
  const countText = (value: number, loading = dataLoading) => (loading ? '—' : String(value));
  const isConstrainedView =
    activeSection === 'properties' || activeSection === 'societies' || activeSection === 'inquiries';

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F5F1E8]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_90%_-10%,rgba(212,175,55,0.08),transparent_45%)]" />

      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#111113] transition-transform duration-300 ease-out md:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between gap-2 border-b border-white/10 px-5 py-5">
          <div className="min-w-0">
            <p className="font-headline-sm text-[17px] leading-tight text-[#F5F1E8]">Yazdani Enterprises</p>
            <p className="mt-1.5 font-label-kicker text-[9px] uppercase tracking-[0.22em] text-[#8E846F]">
              Admin Console
            </p>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileNavOpen(false)}
            className="shrink-0 text-[#9A9285] transition-colors hover:text-[#F3D06B] md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map(({ id, label, icon: NavIcon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectSection(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded border px-3 py-2.5 text-left font-body-sm text-[13px] transition-colors ${
                  isActive
                    ? 'border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#F3D06B]'
                    : 'border-transparent text-[#9A9285] hover:bg-white/5 hover:text-[#F5F1E8]'
                }`}
              >
                <NavIcon size={17} strokeWidth={1.75} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <a
            href="/"
            onClick={() => setMobileNavOpen(false)}
            className="mb-2 flex items-center gap-2 rounded px-3 py-2 font-body-sm text-[12px] text-[#9A9285] transition-colors hover:text-[#F3D06B]"
          >
            <ArrowLeft size={15} />
            View Live Site
          </a>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded border border-white/10 px-3 py-2.5 font-label-md text-[11px] uppercase tracking-[0.1em] text-[#C9B98F] transition-colors hover:border-[#D4AF37]/35 hover:text-[#F3D06B] disabled:opacity-60"
          >
            <LogOut size={17} strokeWidth={1.75} className="shrink-0" />
            {loggingOut ? 'Logging out…' : 'Logout'}
          </button>
        </div>
      </aside>

      <div
        className={`relative min-h-screen md:pl-64 ${isConstrainedView ? 'lg:h-screen lg:overflow-hidden' : ''}`}
      >
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0B0C]/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileNavOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-white/10 text-[#C9B98F] transition-colors hover:border-[#D4AF37]/40 md:hidden"
              >
                <Menu size={19} />
              </button>
              <div className="min-w-0">
                <span className="block font-label-kicker text-[9px] uppercase tracking-[0.2em] text-[#8E846F]">
                  Yazdani Enterprises
                </span>
                <h1 className="truncate font-headline-sm text-[19px] text-[#F5F1E8] sm:text-[21px]">
                  {SECTION_TITLES[activeSection]}
                </h1>
              </div>
            </div>

            <span className="flex shrink-0 items-center gap-2 rounded-sm border border-[#D4AF37]/25 bg-[#D4AF37]/5 px-2.5 py-1.5 sm:px-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-[#D4AF37]/15 font-label-kicker text-[10px] text-[#F3D06B]">
                {user.full_name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden font-body-sm text-[12px] text-[#C9B98F] sm:inline">{user.full_name}</span>
              <span className="text-[#5C554A]">•</span>
              <span className="font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#F3D06B]">
                {user.role}
              </span>
            </span>
          </div>
        </header>

        <main
          className={`relative mx-auto max-w-6xl px-5 py-5 sm:px-8 sm:py-6 lg:px-10 ${
            isConstrainedView ? 'lg:flex lg:h-[calc(100vh-5.5rem)] lg:flex-col lg:overflow-hidden' : ''
          }`}
        >
          {activeSection === 'dashboard' ? (
            <>
              <div>
                <h2 className="font-headline-md text-[26px] text-[#F5F1E8] sm:text-[28px]">
                  Welcome to Yazdani Admin
                </h2>
                <p className="mt-1 font-body-sm text-[13px] text-[#9A9285]">
                  Manage your real estate portfolio, corridors, and access from one place.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded border border-white/10 bg-[#121214] px-5 py-4">
                  <p className="font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#8E846F]">
                    Total Properties
                  </p>
                  <p className="mt-2 font-headline-md text-[28px] leading-none text-[#F3D06B] sm:text-[30px]">
                    {countText(properties.length)}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#121214] px-5 py-4">
                  <p className="font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#8E846F]">
                    Available Plots
                  </p>
                  <p className="mt-2 font-headline-md text-[28px] leading-none text-[#F3D06B] sm:text-[30px]">
                    {countText(availablePlots)}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#121214] px-5 py-4">
                  <p className="font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#8E846F]">
                    Active Societies
                  </p>
                  <p className="mt-2 font-headline-md text-[28px] leading-none text-[#F3D06B] sm:text-[30px]">
                    {countText(activeSocieties)}
                  </p>
                </div>
                <div className="rounded border border-[#D4AF37]/25 bg-[#D4AF37]/5 px-5 py-4">
                  <p className="font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#C9B98F]">
                    Open Inquiries
                  </p>
                  <p className="mt-2 font-headline-md text-[28px] leading-none text-[#F3D06B] sm:text-[30px]">
                    {countText(openInquiries, dataLoading || inquiriesLoading)}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-[#121214] px-5 py-4">
                  <p className="font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#8E846F]">
                    Registered Accounts
                  </p>
                  <p className="mt-2 font-headline-md text-[28px] leading-none text-[#F3D06B] sm:text-[30px]">
                    {countText(users.length)}
                  </p>
                </div>
              </div>

              <section className="mt-4 overflow-hidden rounded border border-white/10 bg-[#121214]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
                  <div>
                    <h2 className="font-title-lg text-[15px] text-[#F5F1E8]">Recent Listings</h2>
                    <p className="mt-0.5 font-body-sm text-[11px] text-[#8E846F]">The latest three properties in your portfolio.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection('properties')}
                    className="flex items-center gap-1.5 rounded-sm border border-[#D4AF37]/30 px-3 py-1.5 font-label-md text-[11px] uppercase tracking-[0.08em] text-[#F3D06B] transition-colors hover:bg-[#D4AF37]/10"
                  >
                    Manage All <span aria-hidden="true">→</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left">
                    <thead>
                      <tr className="border-b border-white/10 font-label-kicker text-[9px] uppercase tracking-[0.16em] text-[#8E846F]">
                        <th scope="col" className="px-4 py-2 font-medium sm:px-5">Title</th>
                        <th scope="col" className="px-3 py-2 font-medium">Society</th>
                        <th scope="col" className="px-3 py-2 font-medium">Type</th>
                        <th scope="col" className="px-3 py-2 font-medium">Price</th>
                        <th scope="col" className="px-4 py-2 font-medium sm:px-5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {recentProperties.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center font-body-sm text-[13px] text-[#8E846F] sm:px-5">
                            {dataLoading ? 'Loading listings…' : 'No listings yet. Add one from the Properties section.'}
                          </td>
                        </tr>
                      ) : (
                        recentProperties.map((property) => (
                          <tr key={property.id} className="font-body-sm text-[12px] text-[#C9B98F]">
                            <td className="max-w-[210px] truncate whitespace-nowrap px-4 py-2.5 font-medium text-[#F5F1E8] sm:px-5">
                              {property.title}
                            </td>
                            <td className="max-w-[160px] truncate whitespace-nowrap px-3 py-2.5">{property.society_name}</td>
                            <td className="max-w-[140px] truncate whitespace-nowrap px-3 py-2.5">{property.property_type}</td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-[#F3D06B]">{property.price_display}</td>
                            <td className="px-4 py-2.5 sm:px-5">
                              <span
                                className={`inline-flex rounded-sm border px-2 py-0.5 font-label-kicker text-[9px] uppercase tracking-[0.1em] ${STATUS_CLASSES[property.status]}`}
                              >
                                {property.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : null}

          {activeSection === 'properties' ? <PropertiesManager /> : null}
          {activeSection === 'societies' ? <SocietiesManager /> : null}
          {activeSection === 'users' ? <UsersAccessPanel currentUserId={user.id} /> : null}
          {activeSection === 'inquiries' ? <InquiriesManager /> : null}
        </main>
      </div>
    </div>
  );
}
