import { useState } from 'react';
import PlotCard from '@/components/home/PlotCard';
import PlotDetailsModal from '@/components/home/PlotDetailsModal';
import { LISTINGS, PLOT_FILTERS, type Listing, type PlotFilter } from '@/data/siteContent';

type ActiveFilter = 'all' | PlotFilter;

export default function FeaturedPlots() {
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  const visibleListings =
    activeFilter === 'all' ? LISTINGS : LISTINGS.filter((listing) => listing.filters.includes(activeFilter));

  return (
    <section id="listings" className="w-full px-space-md py-space-md flex flex-col gap-space-md scroll-mt-16">
      <div className="flex flex-col gap-1">
        <span className="font-label-kicker text-label-kicker text-primary uppercase">CURATED LAND PORTFOLIOS</span>
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
          Featured Karachi Plots for Investment &amp; Construction
        </h2>
      </div>

      <div role="group" aria-label="Filter plots" className="flex items-center gap-space-xs overflow-x-auto pb-1 no-scrollbar">
        {PLOT_FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveFilter(filter.id)}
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

      {visibleListings.map((listing) => (
        <PlotCard key={listing.id} listing={listing} onOpenDetails={setSelectedListing} />
      ))}

      {selectedListing && (
        <PlotDetailsModal listing={selectedListing} onClose={() => setSelectedListing(null)} />
      )}
    </section>
  );
}
