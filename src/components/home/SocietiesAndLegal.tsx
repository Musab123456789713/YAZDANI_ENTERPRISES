import Icon from '@/components/ui/Icon';
import { CONTACT, whatsappLink } from '@/data/siteContent';
import type { Society } from '@/lib/societies';

interface SocietiesListProps {
  societies: Society[];
  loading: boolean;
  error: string;
  onSelect: (society: Society) => void;
}

export function SocietiesList({ societies, loading, error, onSelect }: SocietiesListProps) {
  return (
    <section id="societies" className="w-full px-space-md py-space-lg bg-surface-container-lowest flex flex-col gap-space-md scroll-mt-16">
      <div className="flex flex-col gap-1">
        <span className="font-label-kicker text-label-kicker text-primary uppercase">PREMIER GROWTH CORRIDORS</span>
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
          Invest in Karachi's Foremost Master-Planned Societies
        </h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          High-yield residential files, leased plots, and commercial strips across the Super Highway and Malir Express
          corridors.
        </p>
      </div>

      {error ? (
        <p className="font-body-sm text-body-sm text-[#C9B98F]">
          Live society inventory is unavailable right now. Showing verified highlights instead.
        </p>
      ) : null}

      <div className="flex flex-col gap-space-xs">
        {loading ? (
          Array.from({ length: 5 }, (_, index) => (
            <div
              key={`skeleton-${index}`}
              className="flex animate-pulse items-center gap-3 rounded-xl border border-white/[0.05] bg-surface-container p-space-sm"
            >
              <span className="h-10 w-10 shrink-0 rounded-lg bg-white/[0.08]" />
              <span className="flex flex-1 flex-col gap-2">
                <span className="h-3.5 w-2/5 rounded bg-white/[0.08]" />
                <span className="h-3 w-3/5 rounded bg-white/[0.05]" />
              </span>
            </div>
          ))
        ) : societies.length === 0 ? (
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            No active societies have been published yet.
          </p>
        ) : (
          societies.map((society) => (
            <button
              key={society.id}
              type="button"
              onClick={() => onSelect(society)}
              aria-label={`View details for ${society.name}`}
              className="group flex w-full items-center justify-between gap-space-sm rounded-xl border border-white/[0.05] bg-surface-container p-space-sm text-left transition-colors hover:border-[#D4AF37]/30 hover:bg-surface-container-high"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-container/40 text-primary">
                  <Icon name={society.icon_name || 'building'} className="text-[22px]" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-title-md text-title-md font-semibold text-on-surface">{society.name}</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {[society.subtitle, society.active_plots_label].filter(Boolean).join(' • ')}
                  </span>
                </span>
              </span>
              <Icon
                name="chevron_right"
                className="shrink-0 text-[20px] text-primary transition-transform duration-300 group-hover:translate-x-1"
              />
            </button>
          ))
        )}
      </div>
    </section>
  );
}

export function LegalAdvisory() {
  return (
    <section id="legal" className="w-full px-space-md py-space-lg flex flex-col gap-space-md scroll-mt-16">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-primary">
          <Icon name="verified_user" className="text-[18px]" />
          <span className="font-label-kicker text-label-kicker uppercase">FIDUCIARY TITLE GUARANTEE</span>
        </div>
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
          Protecting Land Capital Through Unwavering Legal Rigor
        </h2>
      </div>
    </section>
  );
}

export function TourCta() {
  return (
    <section id="tour" className="w-full px-space-md pb-space-xl scroll-mt-16">
      <div className="w-full rounded-2xl bg-gradient-to-br from-surface-container-high via-surface-container to-surface-container-low p-space-md flex flex-col gap-space-md shadow-2xl relative overflow-hidden">
        <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-primary/15 blur-3xl pointer-events-none" />

        <div className="flex flex-col gap-1 relative z-10">
          <span className="font-label-kicker text-label-kicker text-primary uppercase">EXCLUSIVE ON-SITE ACQUISITIONS</span>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
            Planning to Buy, Sell or Value a Karachi Plot?
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Speak with our Clifton senior desk. Get certified DC rate assessments, society files scrutiny, and immediate
            buyer matching.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 relative z-10">
          <a
            href={CONTACT.phoneHref}
            className="w-full h-12 rounded-lg bg-surface-container-lowest text-on-surface font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-surface-container-high transition-colors shadow-sm"
          >
            <Icon name="call" className="text-primary text-[20px]" />
            <span>Direct Advisory: {CONTACT.phoneDisplay}</span>
          </a>
          <a
            href={whatsappLink('Hello Yazdani Enterprises I would like to book a society tour')}
            target="_blank"
            rel="noreferrer"
            className="w-full h-12 rounded-lg bg-primary-container text-on-primary-container font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-[0_4px_20px_rgba(212,175,55,0.3)] font-bold"
          >
            <Icon name="explore" className="text-[20px]" />
            <span>Book Society Tour via WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
}
