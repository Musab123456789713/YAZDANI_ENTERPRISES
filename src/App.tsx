import { useEffect, useState } from 'react';
import SiteFooter from '@/components/layout/SiteFooter';
import BottomNav from '@/components/layout/BottomNav';
import SiteHeader from '@/components/layout/SiteHeader';
import FeaturedPlots from '@/components/home/FeaturedPlots';
import HeroSection from '@/components/home/HeroSection';
import SocietyDetailsModal from '@/components/home/SocietyDetailsModal';
import { LegalAdvisory, SocietiesList, TourCta } from '@/components/home/SocietiesAndLegal';
import { TrustIndicators } from '@/components/home/TrustAndStats';
import AdminDashboard from '@/components/auth/AdminDashboard';
import AuthPage from '@/components/auth/AuthPage';
import ResetPasswordPage from '@/components/auth/ResetPasswordPage';
import { getAuthenticatedUser, type AuthUser } from '@/lib/auth';
import type { DemandInput } from '@/data/siteContent';
import { FALLBACK_SOCIETIES, getPublicSocieties, type Society } from '@/lib/societies';

function AdminRoute() {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let active = true;

    getAuthenticatedUser()
      .then((response) => {
        if (!active) return;
        if (response.user.role !== 'admin') {
          window.location.replace('/');
          return;
        }
        setUser(response.user);
      })
      .catch(() => {
        if (active) window.location.replace('/login');
      });

    return () => {
      active = false;
    };
  }, []);

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0B0B0B] text-[#C9B98F]">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#D4AF37]/25 border-t-[#E5C158]" />
        <p className="font-label-md text-[12px] uppercase tracking-[0.18em]">Verifying session…</p>
      </div>
    );
  }

  return <AdminDashboard user={user} />;
}

function PublicSite() {
  const [demand, setDemand] = useState<DemandInput>({ amount: '', unit: 'Cr' });
  const [societies, setSocieties] = useState<Society[]>([]);
  const [societiesLoading, setSocietiesLoading] = useState(true);
  const [societiesError, setSocietiesError] = useState('');
  const [selectedSociety, setSelectedSociety] = useState<Society | null>(null);
  const [societyFilter, setSocietyFilter] = useState('');

  useEffect(() => {
    let active = true;

    getPublicSocieties()
      .then((data) => {
        if (!active) return;
        setSocieties(data);
        setSocietiesError('');
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setSocieties(FALLBACK_SOCIETIES);
        setSocietiesError(caught instanceof Error ? caught.message : 'Unable to load societies.');
      })
      .finally(() => {
        if (active) setSocietiesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleViewMatchingPlots(society: Society) {
    setSocietyFilter(society.name);
    setSelectedSociety(null);
    window.setTimeout(() => {
      document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <SiteHeader />
      <main className="flex flex-col relative w-full pt-16 bg-surface">
        <HeroSection
          demand={demand}
          onDemandChange={setDemand}
          societies={societies}
          societiesError={societiesError}
        />
        <TrustIndicators />
        <FeaturedPlots
          demand={demand}
          societyFilter={societyFilter}
          onClearSocietyFilter={() => setSocietyFilter('')}
        />
        <SocietiesList
          societies={societies}
          loading={societiesLoading}
          error={societiesError}
          onSelect={setSelectedSociety}
        />
        <LegalAdvisory />
        <TourCta />
      </main>
      <SiteFooter />
      <BottomNav />
      {selectedSociety ? (
        <SocietyDetailsModal
          society={selectedSociety}
          onClose={() => setSelectedSociety(null)}
          onViewMatchingPlots={handleViewMatchingPlots}
        />
      ) : null}
    </div>
  );
}

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';

  if (
    pathname === '/login' ||
    pathname === '/admin/login' ||
    pathname === '/register' ||
    pathname === '/admin/register'
  ) {
    return <AuthPage />;
  }

  if (pathname === '/reset-password' || pathname === '/admin/reset-password') {
    return <ResetPasswordPage />;
  }

  if (pathname === '/admin') {
    return <AdminRoute />;
  }

  return <PublicSite />;
}

export default App;
