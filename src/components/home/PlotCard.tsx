import Icon from '@/components/ui/Icon';
import { type ChipTone, type Listing } from '@/data/siteContent';

const CHIP_TONE_CLASS: Record<ChipTone, string> = {
  legal: 'bg-secondary-container/80 text-on-secondary-container',
  hot: 'bg-primary-container/90 text-on-primary-container font-bold',
  commercial: 'bg-surface-container-high text-primary',
  exclusive: 'bg-secondary-container/80 text-on-secondary-container',
};

interface PlotCardProps {
  listing: Listing;
  onOpenDetails: (listing: Listing) => void;
}

export default function PlotCard({ listing, onOpenDetails }: PlotCardProps) {
  return (
    <article className="group flex h-full w-full flex-col overflow-hidden rounded-xl bg-surface-container-low shadow-lg transition-transform duration-300 hover:-translate-y-1">
      <div className="relative w-full h-48 bg-surface-container overflow-hidden">
        <div
          className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
          style={{ backgroundImage: `url('${listing.image}')` }}
          role="img"
          aria-label={listing.title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-transparent to-black/40" />
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-surface-container-lowest/80 backdrop-blur-md text-primary font-label-md text-label-md">
          {listing.society}
        </div>
        <div
          className={`absolute top-3 right-3 px-2 py-0.5 rounded font-label-kicker text-label-kicker uppercase flex items-center gap-1 ${CHIP_TONE_CLASS[listing.chip.tone]}`}
        >
          <Icon name={listing.chip.icon} className="text-[13px]" />
          {listing.chip.label}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-space-xs p-space-md">
        <h3 className="font-title-lg text-title-lg text-on-surface font-semibold">{listing.title}</h3>
        <div className="flex flex-wrap items-center gap-x-space-sm gap-y-1 text-on-surface-variant font-body-sm text-body-sm">
          <span className="flex items-center gap-1">
            <Icon name="square_foot" className="text-[16px] text-primary" />
            {listing.areaLabel}
          </span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1">
            <Icon name={listing.detailIcon} className="text-[16px] text-primary" />
            {listing.detailLabel}
          </span>
          <span aria-hidden="true">•</span>
          <span className="text-primary font-semibold">{listing.highlight}</span>
        </div>

        <div className="mt-auto pt-space-xs flex items-center justify-between gap-space-sm">
          <div className="flex flex-col">
            <span className="font-label-kicker text-label-kicker text-outline uppercase">DEMAND ASKING</span>
            <span className="font-title-lg text-title-lg text-primary font-bold">{listing.price}</span>
          </div>
          <div className="flex items-center gap-space-xs">
            <a
              href={`https://wa.me/923001234567?text=${encodeURIComponent(listing.inquiry)}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp inquiry for ${listing.title}`}
              className="w-10 h-10 rounded-lg bg-surface-container-high text-primary flex items-center justify-center hover:bg-surface-bright transition-colors"
            >
              <Icon name="chat" className="text-[20px]" />
            </a>
            <button
              type="button"
              onClick={() => onOpenDetails(listing)}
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
