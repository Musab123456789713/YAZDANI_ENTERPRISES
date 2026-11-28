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

function PublicSite() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <SiteHeader />
      <main className="flex flex-col relative w-full pt-16 bg-surface">
        <HeroSection />
        <TrustIndicators />
        <FeaturedPlots />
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
    return <AdminDashboard />;
  }

  return <PublicSite />;
}

export default App;
