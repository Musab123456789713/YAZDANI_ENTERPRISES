import { useCallback, useEffect, useRef, useState } from 'react';
import PlotCard from '@/components/home/PlotCard';
import PlotDetailsModal from '@/components/home/PlotDetailsModal';
import Icon from '@/components/ui/Icon';
import {
  LISTINGS,
  PLOT_FILTERS,
  demandToLabel,
  demandToPkr,
  getListingPricePkr,
  type DemandInput,
  type Listing,
  type PlotFilter,
} from '@/data/siteContent';
import { listingMatchesSociety } from '@/lib/societies';

type ActiveFilter = 'all' | PlotFilter;

const CAROUSEL_GAP = 16;

function getCarouselStep(track: HTMLDivElement): number {
  const card = track.querySelector<HTMLElement>('[data-carousel-card]');
  return card ? card.offsetWidth + CAROUSEL_GAP : track.clientWidth;
}

interface FeaturedPlotsProps {
  demand: DemandInput;
  societyFilter: string;
  onClearSocietyFilter: () => void;
}

export default function FeaturedPlots({ demand, societyFilter, onClearSocietyFilter }: FeaturedPlotsProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [activePage, setActivePage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [perView, setPerView] = useState(1);

  const budgetPkr = demandToPkr(demand);
  const visibleListings = LISTINGS.filter((listing) => {
    if (societyFilter && !listingMatchesSociety(listing.society, societyFilter)) return false;
    if (activeFilter !== 'all' && !listing.filters.includes(activeFilter)) return false;
    if (budgetPkr === null) return true;
    const price = getListingPricePkr(listing.price);
    // Treat the typed amount as "up to or around" the budget with a small overage.
    return price === null || price <= budgetPkr * 1.15;
  });

  const updateCarouselState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth);
    const scrollLeft = track.scrollLeft;
    const step = getCarouselStep(track);
    const cardsPerView = step > 0 ? Math.max(1, Math.floor((track.clientWidth + CAROUSEL_GAP) / step)) : 1;
    const pages = Math.max(1, Math.ceil(visibleListings.length / cardsPerView));
    const page = maxScrollLeft > 0 ? Math.min(pages - 1, Math.round((scrollLeft / maxScrollLeft) * (pages - 1))) : 0;

    setPerView(cardsPerView);
    setPageCount(pages);
    setActivePage(page);
    setCanScrollPrev(scrollLeft > 4);
    setCanScrollNext(scrollLeft < maxScrollLeft - 4);
  }, [visibleListings.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    updateCarouselState();
    track.addEventListener('scroll', updateCarouselState, { passive: true });
    window.addEventListener('resize', updateCarouselState);

    return () => {
      track.removeEventListener('scroll', updateCarouselState);
      window.removeEventListener('resize', updateCarouselState);
    };
  }, [updateCarouselState]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    track.scrollTo({ left: 0, behavior: 'smooth' });
    setActivePage(0);
  }, [activeFilter, budgetPkr, societyFilter]);

  const scrollToPage = (page: number) => {
    const track = trackRef.current;
    if (!track) return;

    const cards = track.querySelectorAll<HTMLElement>('[data-carousel-card]');
    const targetIndex = Math.min(Math.max(page * perView, 0), cards.length - 1);
    const target = cards[targetIndex];
    if (!target) return;

    const left = target.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
    track.scrollTo({ left, behavior: 'smooth' });
  };

  const handleFilterChange = (filter: ActiveFilter) => {
    setActiveFilter(filter);
    setActivePage(0);
    trackRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  const arrowClass =
    'flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/35 bg-surface-container text-primary transition-colors hover:border-[#d4af37]/70 hover:bg-[#d4af37]/10 focus:outline-none focus:ring-1 focus:ring-[#d4af37]/60 disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <section id="listings" className="w-full px-space-md py-space-md flex flex-col gap-space-md scroll-mt-16">
      <div className="flex items-end justify-between gap-space-md">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-label-kicker text-label-kicker text-primary uppercase">CURATED LAND PORTFOLIOS</span>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
            Featured Karachi Plots for Investment &amp; Construction
          </h2>
        </div>

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <button
            type="button"
            aria-label="Previous plots"
            onClick={() => scrollToPage(activePage - 1)}
            disabled={!canScrollPrev}
            className={arrowClass}
          >
            <Icon name="chevron_left" className="text-[22px]" />
          </button>
          <button
            type="button"
            aria-label="Next plots"
            onClick={() => scrollToPage(activePage + 1)}
            disabled={!canScrollNext}
            className={arrowClass}
          >
            <Icon name="chevron_right" className="text-[22px]" />
          </button>
        </div>
      </div>

      <div role="group" aria-label="Filter plots" className="flex items-center gap-space-xs overflow-x-auto pb-1 no-scrollbar">
        {PLOT_FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleFilterChange(filter.id)}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-full font-label-md text-label-md transition-colors ${
                isActive
                  ? 'bg-primary-container text-on-primary-container shadow-sm font-bold'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {societyFilter ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#E5C158]">
            <Icon name="location_on" className="text-[14px]" />
            {societyFilter}
          </span>
          <button
            type="button"
            onClick={onClearSocietyFilter}
            className="font-label-md text-[11px] uppercase tracking-[0.08em] text-[#C9B98F] underline underline-offset-4 transition-colors hover:text-[#F5F1E8]"
          >
            Clear society
          </button>
        </div>
      ) : null}

      {budgetPkr !== null ? (
        <div className="flex items-center gap-2 font-label-kicker text-[10px] uppercase tracking-[0.14em] text-[#C9B98F]">
          <Icon name="payments" className="text-[15px] text-[#D4AF37]" />
          <span>Matching plots around {demandToLabel(demand)}</span>
        </div>
      ) : null}

      {visibleListings.length === 0 ? (
        <p className="font-body-md text-body-md text-on-surface-variant">
          No plots match this selection. Clear the society filter or Demand Range to see all verified inventory.
        </p>
      ) : null}

      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured Karachi plots"
        tabIndex={0}
        className="no-scrollbar flex snap-x snap-mandatory scroll-smooth items-stretch gap-4 overflow-x-auto overscroll-x-contain py-2 focus:outline-none"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {visibleListings.map((listing) => (
          <div
            key={listing.id}
            data-carousel-card
            className="flex min-w-0 w-[86%] shrink-0 snap-start sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(25%-0.75rem)]"
          >
            <PlotCard listing={listing} onOpenDetails={setSelectedListing} />
          </div>
        ))}
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-1.5" aria-label="Carousel pagination">
          {Array.from({ length: pageCount }, (_, page) => (
            <button
              key={page}
              type="button"
              aria-label={`Go to slide ${page + 1}`}
              aria-current={page === activePage ? 'true' : undefined}
              onClick={() => scrollToPage(page)}
              className={`h-1.5 rounded-full transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-[#d4af37]/60 ${
                page === activePage ? 'w-6 bg-primary-container' : 'w-1.5 bg-outline-variant/70 hover:bg-outline'
              }`}
            />
          ))}
        </div>
      )}

      {selectedListing && (
        <PlotDetailsModal listing={selectedListing} onClose={() => setSelectedListing(null)} />
      )}
    </section>
  );
}
