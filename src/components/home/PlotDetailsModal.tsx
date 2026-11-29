import { useEffect } from 'react';
import Icon from '@/components/ui/Icon';
import { CONTACT, whatsappLink } from '@/data/siteContent';
import { propertyToWhatsappMessage, type Property } from '@/lib/properties';

interface PlotDetailsModalProps {
  property: Property;
  onClose: () => void;
}

export default function PlotDetailsModal({ property, onClose }: PlotDetailsModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const society = property.corridor
    ? `${property.society_name}, ${property.corridor}`
    : property.society_name;
  const rows = [
    { icon: 'location_city', label: 'Society', value: society },
    { icon: 'square_foot', label: 'Plot Size', value: property.plot_size || 'On request' },
    { icon: 'domain', label: 'Type', value: property.property_type },
    { icon: 'bolt', label: 'Status', value: property.status },
    ...(property.location_details
      ? [{ icon: 'place', label: 'Location', value: property.location_details }]
      : []),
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
        className="relative flex max-h-[92vh] w-full max-w-md flex-col gap-space-md overflow-y-auto rounded-2xl border border-[#d4af37]/30 bg-surface-container-low p-space-md shadow-2xl animate-slide-up"
      >
        <div className="flex items-start justify-between gap-space-sm">
          <div className="flex flex-col gap-1">
            <span className="font-label-kicker text-label-kicker text-primary uppercase">
              {property.is_verified === 1 ? 'Verified Listing' : property.property_type}
            </span>
            <h2 id="plot-details-title" className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              {property.title}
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

        {property.image_url ? (
          <img
            src={property.image_url}
            alt={property.title}
            loading="lazy"
            className="h-44 w-full rounded-xl border border-[#d4af37]/20 object-cover"
          />
        ) : null}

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
          <span className="font-title-lg text-title-lg text-primary font-bold">{property.price_display}</span>
        </div>

        <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
          {property.description || 'Every plot is physically verified with survey pegs on ground before any advance is paid.'}
        </p>

        {property.features.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {property.features.map((feature, index) => (
              <span
                key={`${feature}-${index}`}
                className="rounded-full border border-[#d4af37]/25 bg-[#d4af37]/10 px-2.5 py-1 font-label-kicker text-[10px] uppercase tracking-[0.08em] text-primary"
              >
                {feature}
              </span>
            ))}
          </div>
        ) : null}

        {property.gallery_urls.length > 0 ? (
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {property.gallery_urls.map((url, index) => (
              <img
                key={`${url}-${index}`}
                src={url}
                alt={`${property.title} gallery ${index + 1}`}
                loading="lazy"
                className="h-16 w-20 shrink-0 rounded-lg border border-[#d4af37]/20 object-cover"
              />
            ))}
          </div>
        ) : null}

        <div className="flex flex-col gap-2.5">
          <a
            href={whatsappLink(propertyToWhatsappMessage(property))}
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
