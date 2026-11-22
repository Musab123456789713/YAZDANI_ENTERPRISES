import SiteFooter from '@/components/layout/SiteFooter';
import BottomNav from '@/components/layout/BottomNav';
import SiteHeader from '@/components/layout/SiteHeader';
import FeaturedPlots from '@/components/home/FeaturedPlots';
import HeroSection from '@/components/home/HeroSection';
import { LegalAdvisory, SocietiesList, TourCta } from '@/components/home/SocietiesAndLegal';
import { StatsGrid, TrustIndicators } from '@/components/home/TrustAndStats';

function App() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <SiteHeader />
      <main className="flex flex-col relative w-full pt-16 bg-surface">
        <HeroSection />
        <TrustIndicators />
        <StatsGrid />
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

export default App;
