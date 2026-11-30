import { useCallback, useEffect, useRef, useState } from 'react';
import PlotCard from '@/components/home/PlotCard';
import PlotDetailsModal from '@/components/home/PlotDetailsModal';
import Icon from '@/components/ui/Icon';
import { PLOT_FILTERS, demandToLabel, type DemandInput, type PlotFilter } from '@/data/siteContent';
import { propertyMatchesPlotFilter } from '@/lib/propertyFormat';
import type { Property } from '@/lib/properties';

type ActiveFilter = 'all' | PlotFilter;

export interface FeaturedPlotFilters {
  society: string;
  type: string;
  demand: DemandInput;
}

const CAROUSEL_GAP = 16;

function getCarouselStep(track: HTMLDivElement): number {
  const card = track.querySelector<HTMLElement>('[data-carousel-card]');
  return card ? card.offsetWidth + CAROUSEL_GAP : track.clientWidth;
}

interface FeaturedPlotsProps {
  properties: Property[];
  loading: boolean;
  error: string;
  filters: FeaturedPlotFilters;
  onClearSociety: () => void;
  onClearDemand: () => void;
  onClearType: () => void;
}

export default function FeaturedPlots({
  properties,
  loading,
  error,
  filters,
  onClearSociety,
  onClearDemand,
  onClearType,
}: FeaturedPlotsProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [activePage, setActivePage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [perView, setPerView] = useState(1);

  const visibleProperties = properties.filter(
    (property) => activeFilter === 'all' || propertyMatchesPlotFilter(property, activeFilter),
  );
  const hasDemand = filters.demand.amount.trim().length > 0;

  const updateCarouselState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth);
    const scrollLeft = track.scrollLeft;
    const step = getCarouselStep(track);
    const cardsPerView = step > 0 ? Math.max(1, Math.floor((track.clientWidth + CAROUSEL_GAP) / step)) : 1;
    const pages = Math.max(1, Math.ceil(visibleProperties.length / cardsPerView));
    const page = maxScrollLeft > 0 ? Math.min(pages - 1, Math.round((scrollLeft / maxScrollLeft) * (pages - 1))) : 0;

    setPerView(cardsPerView);
    setPageCount(pages);
    setActivePage(page);
    setCanScrollPrev(scrollLeft > 4);
    setCanScrollNext(scrollLeft < maxScrollLeft - 4);
  }, [visibleProperties.length]);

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
  }, [activeFilter, filters.society, filters.type, filters.demand.amount, filters.demand.unit]);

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
          <span className="font-label-kicker text-label-kicker text-primary uppercase">VERIFIED LIVE INVENTORY</span>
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

      {filters.society || filters.type || hasDemand ? (
        <div className="flex flex-wrap items-center gap-2">
          {filters.society ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#E5C158]">
              <Icon name="location_on" className="text-[14px]" />
              {filters.society}
              <button type="button" aria-label="Clear society filter" onClick={onClearSociety} className="ml-1 text-[#F5F1E8]">
                <Icon name="close" className="text-[13px]" />
              </button>
            </span>
          ) : null}
          {filters.type ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/20 bg-[#D4AF37]/5 px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#C9B98F]">
              {filters.type}
              <button type="button" aria-label="Clear property type filter" onClick={onClearType} className="ml-1 text-[#F5F1E8]">
                <Icon name="close" className="text-[13px]" />
              </button>
            </span>
          ) : null}
          {hasDemand ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/20 bg-[#D4AF37]/5 px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#C9B98F]">
              <Icon name="payments" className="text-[14px]" />
              Up to {demandToLabel(filters.demand)}
              <button type="button" aria-label="Clear demand filter" onClick={onClearDemand} className="ml-1 text-[#F5F1E8]">
                <Icon name="close" className="text-[13px]" />
              </button>
            </span>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div role="status" className="font-body-sm text-body-sm text-[#E5C158]">
          Live inventory is unavailable right now — showing verified offline listings.
        </div>
      ) : null}

      {loading ? (
        <div className="flex gap-4 overflow-hidden" aria-label="Loading properties">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-72 w-[86%] shrink-0 animate-pulse rounded-xl bg-surface-container sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]" />
          ))}
        </div>
      ) : visibleProperties.length === 0 ? (
        <p className="font-body-md text-body-md text-on-surface-variant">
          No plots match this selection. Clear a filter above to see all verified inventory.
        </p>
      ) : (
        <div className="max-h-[68vh] overflow-y-auto pr-2">
          <div
            ref={trackRef}
            role="region"
            aria-roledescription="carousel"
            aria-label="Featured Karachi plots"
            tabIndex={0}
            className="no-scrollbar flex snap-x snap-mandatory scroll-smooth items-stretch gap-4 overflow-x-auto overscroll-x-contain py-2 focus:outline-none"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {visibleProperties.map((property) => (
              <div
                key={property.id}
                data-carousel-card
                className="flex min-w-0 w-[86%] shrink-0 snap-start sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(25%-0.75rem)]"
              >
                <PlotCard property={property} onOpenDetails={setSelectedProperty} />
              </div>
            ))}
          </div>
        </div>
      )}

      {pageCount > 1 && !loading && visibleProperties.length > 0 ? (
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
      ) : null}

      {selectedProperty ? (
        <PlotDetailsModal property={selectedProperty} onClose={() => setSelectedProperty(null)} />
      ) : null}
    </section>
  );
}
