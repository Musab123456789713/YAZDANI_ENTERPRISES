import { useEffect, useState } from 'react';
import LuxuryDropdown from '@/components/ui/LuxuryDropdown';
import Icon from '@/components/ui/Icon';
import { IMAGES, PROPERTY_TYPE_OPTIONS, SOCIETY_OPTIONS, demandToLabel, type DemandInput, whatsappLink } from '@/data/siteContent';
import { societyLabel, type Society } from '@/lib/societies';

interface HeroSectionProps {
  demand: DemandInput;
  onDemandChange: (demand: DemandInput) => void;
  societies: Society[];
  societiesError: string;
}

export default function HeroSection({ demand, onDemandChange, societies, societiesError }: HeroSectionProps) {
  const [society, setSociety] = useState('');
  const [propertyType, setPropertyType] = useState(PROPERTY_TYPE_OPTIONS[0]);

  const societyOptions = societiesError
    ? SOCIETY_OPTIONS
    : societies.map((item) => societyLabel(item));

  useEffect(() => {
    if (societyOptions.length > 0 && !societyOptions.includes(society)) {
      setSociety(societyOptions[0]);
    }
  }, [societyOptions, society]);

  const searchMessage = `Hello Yazdani Enterprises, I am looking for a ${propertyType} in ${
    society || 'a verified Karachi society'
  } within ${demandToLabel(demand)}`;

  return (
    <section id="top" className="relative w-full px-space-md pt-space-lg pb-space-xl overflow-visible">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${IMAGES.heroBackdrop}')` }}
        role="img"
        aria-label="Aerial view of a master-planned residential development in Karachi at sunset"
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-surface/85 via-surface/65 to-surface" />

      <div className="relative z-10 flex flex-col w-full">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container/40 text-primary w-fit shadow-md">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span className="font-label-kicker text-label-kicker tracking-widest uppercase text-primary">
            PREMIUM REAL ESTATE SOLUTIONS
          </span>
        </div>

        <h1 className="mt-space-md font-headline-lg-mobile text-headline-lg-mobile text-on-surface leading-tight font-semibold tracking-tight">
          Invest Today,
          <br />
          <span className="text-[#d4af37] italic">Secure Your Tomorrow</span>
        </h1>

        <p className="mt-space-sm font-body-md text-body-md text-on-surface-variant max-w-sm">
          Discover verified residential &amp; commercial plots in Karachi's prime societies. Backed by 25+ years of
          verified title scrutiny and transparent transfers.
        </p>

        <div className="relative z-20 mt-space-lg w-full rounded-2xl border border-[#D4AF37]/25 bg-[#141414]/95 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65),0_0_32px_rgba(212,175,55,0.06)] backdrop-blur-xl sm:p-5">
          <div className="flex items-center border-b border-white/[0.07] pb-3">
            <span className="flex min-w-0 items-center gap-2 font-label-kicker text-[11px] uppercase tracking-[0.2em] text-[#E5C158]">
              <Icon name="tune" className="shrink-0 text-[16px] text-[#D4AF37]" />
              Society Quick Finder
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3.5">
            <LuxuryDropdown
              id="hero-society"
              label="Society / Corridor"
              icon="location_on"
              options={societyOptions}
              value={society}
              onChange={setSociety}
            />
            <LuxuryDropdown
              id="hero-property-type"
              label="Property Type"
              icon="home_pin"
              options={PROPERTY_TYPE_OPTIONS}
              value={propertyType}
              onChange={setPropertyType}
            />

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="hero-demand" className="font-label-kicker text-[11px] uppercase tracking-[0.18em] text-[#B9B0A0]">
                Demand Range
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-label-kicker text-[11px] font-bold tracking-[0.14em] text-[#D4AF37]">
                  PKR
                </span>
                <input
                  id="hero-demand"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={demand.amount}
                  onChange={(event) => onDemandChange({ ...demand, amount: event.target.value })}
                  placeholder="e.g. 1.5 or 85"
                  className="h-12 w-full rounded-xl border border-white/10 bg-[#141414] pl-[3.75rem] pr-[6.5rem] font-body-md text-[13px] text-[#F5F1E8] outline-none transition-colors placeholder:text-[#6E675C] hover:border-[#D4AF37]/35 focus:border-[#D4AF37]/60 focus:ring-1 focus:ring-[#D4AF37]/30"
                />
                <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0B0B0B]/80 p-0.5">
                  {(['Lac', 'Cr'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      aria-pressed={demand.unit === unit}
                      onClick={() => onDemandChange({ ...demand, unit })}
                      className={`rounded-md px-2 py-1.5 font-label-kicker text-[10px] uppercase tracking-[0.12em] transition-colors ${
                        demand.unit === unit
                          ? 'bg-[#D4AF37]/20 text-[#F3D06B] shadow-[inset_0_0_0_1px_rgba(212,175,55,0.35)]'
                          : 'text-[#8C8578] hover:text-[#F5F1E8]'
                      }`}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <a
              href={whatsappLink(searchMessage)}
              target="_blank"
              rel="noreferrer"
              className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#E5C158]/40 bg-[#D4AF37] font-label-md text-[12px] font-bold uppercase tracking-[0.16em] text-[#0B0B0C] transition-colors duration-200 hover:bg-[#C9A32E] active:scale-[0.985] active:bg-[#B89124]"
            >
              <Icon name="search" className="text-[20px]" />
              <span>Search Verified Plots</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
