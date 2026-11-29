import Icon from '@/components/ui/Icon';
import { IMAGES, whatsappLink, type ChipTone } from '@/data/siteContent';
import { propertyToWhatsappMessage, type Property } from '@/lib/properties';

const CHIP_TONE_CLASS: Record<ChipTone, string> = {
  legal: 'bg-secondary-container/80 text-on-secondary-container',
  hot: 'bg-primary-container/90 text-on-primary-container font-bold',
  commercial: 'bg-surface-container-high text-primary',
  exclusive: 'bg-secondary-container/80 text-on-secondary-container',
};

interface PlotCardProps {
  property: Property;
  onOpenDetails: (property: Property) => void;
}

function chipsForProperty(property: Property): { icon: string; label: string; tone: ChipTone }[] {
  const chips: { icon: string; label: string; tone: ChipTone }[] = [];
  if (property.is_verified === 1) chips.push({ icon: 'verified', label: 'Verified', tone: 'legal' });
  if (property.is_featured === 1) chips.push({ icon: 'star', label: 'Featured', tone: 'exclusive' });
  if (chips.length > 0) return chips;

  if (property.property_type === 'Commercial Plot') {
    return [{ icon: 'storefront', label: 'Commercial', tone: 'commercial' }];
  }
  return [{ icon: 'local_fire_department', label: 'Hot Deal', tone: 'hot' }];
}

function detailForProperty(property: Property): { icon: string; label: string } {
  if (property.property_type === 'Commercial Plot') return { icon: 'domain', label: 'Commercial Belt' };
  if (property.features.some((feature) => /corner|park/i.test(feature))) {
    return { icon: 'park', label: 'Park & Corner' };
  }
  return { icon: 'square_foot', label: property.plot_size || 'Plot' };
}

export default function PlotCard({ property, onOpenDetails }: PlotCardProps) {
  const chips = chipsForProperty(property);
  const detail = detailForProperty(property);
  const societyLabel = property.corridor
    ? `${property.society_name}, ${property.corridor}`
    : property.society_name;

  return (
    <article className="group flex h-full w-full flex-col overflow-hidden rounded-xl bg-surface-container-low shadow-lg transition-transform duration-300 hover:-translate-y-1">
      <div className="relative w-full h-48 bg-surface-container overflow-hidden">
        <img
          src={property.image_url || IMAGES.heroBackdrop}
          alt={property.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-transparent to-black/40" />
        <div className="absolute top-3 left-3 max-w-[70%] truncate rounded bg-surface-container-lowest/80 px-2.5 py-1 font-label-md text-label-md text-primary backdrop-blur-md">
          {societyLabel}
        </div>
        <div className="absolute top-3 right-3 flex max-w-[28%] flex-wrap items-center justify-end gap-1">
          {chips.map((chip) => (
            <span
              key={chip.label}
              className={`flex items-center gap-1 rounded px-2 py-0.5 font-label-kicker text-label-kicker uppercase ${CHIP_TONE_CLASS[chip.tone]}`}
            >
              <Icon name={chip.icon} className="text-[13px]" />
              {chip.label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-space-xs p-space-md">
        <h3 className="font-title-lg text-title-lg text-on-surface font-semibold">{property.title}</h3>
        <div className="flex flex-wrap items-center gap-x-space-sm gap-y-1 text-on-surface-variant font-body-sm text-body-sm">
          <span className="flex items-center gap-1">
            <Icon name="square_foot" className="text-[16px] text-primary" />
            {property.plot_size || 'Size on request'}
          </span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1">
            <Icon name={detail.icon} className="text-[16px] text-primary" />
            {detail.label}
          </span>
          <span aria-hidden="true">•</span>
          <span className="text-primary font-semibold">{property.status}</span>
        </div>

        <div className="mt-auto pt-space-xs flex items-center justify-between gap-space-sm">
          <div className="flex flex-col">
            <span className="font-label-kicker text-label-kicker text-outline uppercase">DEMAND ASKING</span>
            <span className="font-title-lg text-title-lg text-primary font-bold">{property.price_display}</span>
          </div>
          <div className="flex items-center gap-space-xs">
            <a
              href={whatsappLink(propertyToWhatsappMessage(property))}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp inquiry for ${property.title}`}
              className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center hover:bg-surface-bright transition-colors"
            >
              <Icon name="chat" className="text-[20px]" />
            </a>
            <button
              type="button"
              onClick={() => onOpenDetails(property)}
              className="h-10 px-3.5 rounded-lg bg-primary-container text-on-primary-container font-label-md text-label-md flex items-center gap-1 hover:bg-primary transition-colors font-bold"
            >
              Details
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
