import { useEffect, useState } from 'react';
import SiteFooter from '@/components/layout/SiteFooter';
import BottomNav from '@/components/layout/BottomNav';
import SiteHeader from '@/components/layout/SiteHeader';
import FeaturedPlots from '@/components/home/FeaturedPlots';
import HeroSection from '@/components/home/HeroSection';
import { LegalAdvisory, SocietiesList, TourCta } from '@/components/home/SocietiesAndLegal';
import { TrustIndicators } from '@/components/home/TrustAndStats';
import AdminDashboard from '@/components/auth/AdminDashboard';
import AuthPage from '@/components/auth/AuthPage';
import ResetPasswordPage from '@/components/auth/ResetPasswordPage';
import { getAuthenticatedUser, type AuthUser } from '@/lib/auth';
import type { DemandInput } from '@/data/siteContent';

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

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <SiteHeader />
      <main className="flex flex-col relative w-full pt-16 bg-surface">
        <HeroSection demand={demand} onDemandChange={setDemand} />
        <TrustIndicators />
        <FeaturedPlots demand={demand} />
        <SocietiesList />
        <LegalAdvisory />
        <TourCta />
      </main>
      <SiteFooter />
      <BottomNav />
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
