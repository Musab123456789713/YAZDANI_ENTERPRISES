import Icon from '@/components/ui/Icon';
import { STATS, TRUST_ITEMS } from '@/data/siteContent';

export function TrustIndicators() {
  return (
    <section className="w-full px-space-md py-space-md bg-surface-container-lowest">
      <div className="grid grid-cols-2 gap-space-xs">
        {TRUST_ITEMS.map((item) => (
          <div
            key={item.title}
            className="p-space-sm rounded-lg bg-surface-container flex flex-col gap-1 transition-transform duration-300 hover:-translate-y-0.5"
          >
            <div className="w-8 h-8 rounded-full bg-secondary-container/30 text-primary flex items-center justify-center">
              <Icon name={item.icon} className="text-[18px]" />
            </div>
            <span className="font-title-md text-title-md text-on-surface font-semibold">{item.title}</span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">{item.subtitle}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function StatsGrid() {
  return (
    <section className="w-full px-space-md py-space-lg">
      <div className="rounded-xl bg-surface-container-low p-space-md shadow-lg">
        <div className="grid grid-cols-2 gap-y-space-md gap-x-space-sm">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col">
              <span className="font-headline-sm text-headline-sm text-primary font-bold">{stat.value}</span>
              <span className="font-body-sm text-body-sm text-on-surface font-semibold">{stat.label}</span>
              <span className="font-label-kicker text-label-kicker text-outline mt-0.5">{stat.note}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
