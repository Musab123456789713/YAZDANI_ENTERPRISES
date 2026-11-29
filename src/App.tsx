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
import {
  PROPERTY_TYPE_OPTIONS,
  SOCIETY_OPTIONS,
  demandToPkr,
  type DemandInput,
} from '@/data/siteContent';
import { normalizeSocietyKey } from '@/lib/propertyFormat';
import {
  FALLBACK_PROPERTIES,
  filterProperties,
  getPublicProperties,
  type Property,
  type QuickFinderSelection,
} from '@/lib/properties';
import { FALLBACK_SOCIETIES, getPublicSocieties, societyLabel, type Society } from '@/lib/societies';

interface PropertyFilterState {
  society: string;
  type: string;
  demand: DemandInput;
}

const EMPTY_DEMAND: DemandInput = { amount: '', unit: 'Cr' };
const EMPTY_FILTERS: PropertyFilterState = { society: '', type: '', demand: EMPTY_DEMAND };
const INITIAL_QUICK_FINDER = {
  society: SOCIETY_OPTIONS[0] ?? '',
  propertyType: PROPERTY_TYPE_OPTIONS[0] ?? '',
};

function societyFilterName(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

function matchingSocietyOption(value: string, options: string[]): string {
  const key = normalizeSocietyKey(value);
  return options.find((option) => normalizeSocietyKey(option) === key) ?? value;
}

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
  const [societies, setSocieties] = useState<Society[]>([]);
  const [societiesLoading, setSocietiesLoading] = useState(true);
  const [societiesError, setSocietiesError] = useState('');
  const [selectedSociety, setSelectedSociety] = useState<Society | null>(null);
  const [quickFinder, setQuickFinder] = useState(INITIAL_QUICK_FINDER);
  const [propertyFilters, setPropertyFilters] = useState<PropertyFilterState>(EMPTY_FILTERS);
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertiesLoading, setPropertiesLoading] = useState(true);
  const [propertiesError, setPropertiesError] = useState('');

  function alignQuickFinderSociety(labels: string[]) {
    if (labels.length === 0) return;
    setQuickFinder((current) =>
      labels.some((label) => normalizeSocietyKey(label) === normalizeSocietyKey(current.society))
        ? current
        : { ...current, society: labels[0] },
    );
  }

  useEffect(() => {
    let active = true;

    getPublicSocieties()
      .then((data) => {
        if (!active) return;
        setSocieties(data);
        setSocietiesError('');
        alignQuickFinderSociety(data.map(societyLabel));
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setSocieties(FALLBACK_SOCIETIES);
        setSocietiesError(caught instanceof Error ? caught.message : 'Unable to load societies.');
        alignQuickFinderSociety(FALLBACK_SOCIETIES.map(societyLabel));
      })
      .finally(() => {
        if (active) setSocietiesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setPropertiesLoading(true);
    const selection = {
      society: propertyFilters.society,
      type: propertyFilters.type,
      maxPricePkr: demandToPkr(propertyFilters.demand) ?? undefined,
    };

    getPublicProperties({
      society: selection.society || undefined,
      type: selection.type || undefined,
      maxPricePkr: selection.maxPricePkr,
    })
      .then((data) => {
        if (!active) return;
        setProperties(data);
        setPropertiesError('');
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setProperties(filterProperties(FALLBACK_PROPERTIES, selection));
        setPropertiesError(caught instanceof Error ? caught.message : 'Unable to load properties.');
      })
      .finally(() => {
        if (active) setPropertiesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [propertyFilters]);

  function scrollToListings() {
    window.setTimeout(() => {
      document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }

  function handleViewMatchingPlots(society: Society) {
    const options = societies.length > 0 ? societies.map(societyLabel) : FALLBACK_SOCIETIES.map(societyLabel);
    setQuickFinder((current) => ({
      ...current,
      society: matchingSocietyOption(society.name, options),
      propertyType: '',
    }));
    setPropertyFilters({
      society: societyFilterName(society.name),
      type: '',
      demand: { ...EMPTY_DEMAND },
    });
    setSelectedSociety(null);
    scrollToListings();
  }

  function handleQuickFinderSearch(selection: QuickFinderSelection) {
    setQuickFinder((current) => ({
      ...current,
      society: selection.society || '',
      propertyType: selection.propertyType || '',
    }));
    setPropertyFilters({
      society: societyFilterName(selection.society || ''),
      type: selection.propertyType || '',
      demand: selection.demand ? { ...selection.demand } : { ...EMPTY_DEMAND },
    });
    scrollToListings();
  }

  function handleClearSociety() {
    setQuickFinder((current) => ({ ...current, society: '' }));
    setPropertyFilters((current) => ({ ...current, society: '' }));
  }

  function handleClearType() {
    setQuickFinder((current) => ({ ...current, propertyType: '' }));
    setPropertyFilters((current) => ({ ...current, type: '' }));
  }

  function handleClearDemand() {
    setPropertyFilters((current) => ({ ...current, demand: { ...EMPTY_DEMAND } }));
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <SiteHeader />
      <main className="flex flex-col relative w-full pt-16 bg-surface">
        <HeroSection
          demand={propertyFilters.demand}
          onDemandChange={(demand) => setPropertyFilters((current) => ({ ...current, demand }))}
          societies={societies}
          societiesError={societiesError}
          society={quickFinder.society}
          onSocietyChange={(society) => setQuickFinder((current) => ({ ...current, society }))}
          propertyType={quickFinder.propertyType}
          onPropertyTypeChange={(propertyType) => setQuickFinder((current) => ({ ...current, propertyType }))}
          onSearch={handleQuickFinderSearch}
        />
        <TrustIndicators />
        <FeaturedPlots
          properties={properties}
          loading={propertiesLoading}
          error={propertiesError}
          filters={propertyFilters}
          onClearSociety={handleClearSociety}
          onClearDemand={handleClearDemand}
          onClearType={handleClearType}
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
