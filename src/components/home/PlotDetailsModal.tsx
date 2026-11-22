import { useEffect } from 'react';
import Icon from '@/components/ui/Icon';
import { CONTACT, whatsappLink, type Listing } from '@/data/siteContent';

interface PlotDetailsModalProps {
  listing: Listing;
  onClose: () => void;
}

export default function PlotDetailsModal({ listing, onClose }: PlotDetailsModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const rows = [
    { icon: 'location_city', label: 'Society', value: listing.society },
    { icon: 'square_foot', label: 'Plot Size', value: listing.areaLabel },
    { icon: listing.detailIcon, label: 'Feature', value: listing.detailLabel },
    { icon: 'bolt', label: 'Status', value: listing.highlight },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-space-md">
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        className="absolute inset-0 bg-surface-container-lowest/80 backdrop-blur-sm animate-fade-in"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plot-details-title"
        className="relative w-full max-w-md rounded-2xl bg-surface-container-low border border-[#d4af37]/30 shadow-2xl p-space-md flex flex-col gap-space-md animate-slide-up"
      >
        <div className="flex items-start justify-between gap-space-sm">
          <div className="flex flex-col gap-1">
            <span className="font-label-kicker text-label-kicker text-primary uppercase">{listing.chip.label}</span>
            <h2 id="plot-details-title" className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              {listing.title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-9 h-9 shrink-0 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="rounded-xl bg-surface-container divide-y divide-outline-variant/30">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-space-sm px-space-sm py-3">
              <span className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                <Icon name={row.icon} className="text-[16px] text-primary" />
                {row.label}
              </span>
              <span className="font-body-md text-body-md text-on-surface font-semibold text-right">{row.value}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span className="font-label-kicker text-label-kicker text-outline uppercase">DEMAND ASKING</span>
          <span className="font-title-lg text-title-lg text-primary font-bold">{listing.price}</span>
        </div>

        <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
          Every plot is physically verified with survey pegs on ground before any advance is paid.
        </p>

        <div className="flex flex-col gap-2.5">
          <a
            href={whatsappLink(listing.inquiry)}
            target="_blank"
            rel="noreferrer"
            className="w-full h-12 rounded-lg bg-primary-container text-on-primary-container font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-primary transition-colors font-bold"
          >
            <Icon name="forum" className="text-[20px]" />
            <span>Inquire on WhatsApp</span>
          </a>
          <a
            href={CONTACT.phoneHref}
            className="w-full h-12 rounded-lg bg-surface-container-high text-primary font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-surface-bright transition-colors"
          >
            <Icon name="call" className="text-[20px]" />
            <span>Call Desk {CONTACT.phoneDisplay}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
