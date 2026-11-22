import { useState, type ReactNode } from 'react';
import Icon from '@/components/ui/Icon';
import {
  DEMAND_RANGE_OPTIONS,
  IMAGES,
  PROPERTY_TYPE_OPTIONS,
  SOCIETY_OPTIONS,
  whatsappLink,
} from '@/data/siteContent';

interface SelectFieldProps {
  id: string;
  label: string;
  icon: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

function SelectField({ id, label, icon, options, value, onChange }: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-label-md text-label-md text-on-surface-variant">
        {label}
      </label>
      <div className="relative w-full">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full h-12 px-3 pl-9 pr-9 rounded-lg bg-surface-container text-on-surface font-body-md text-body-md appearance-none cursor-pointer transition-colors hover:bg-surface-bright focus:outline-none focus:bg-surface-bright focus:ring-1 focus:ring-primary/60"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <Icon name={icon} className="absolute left-2.5 top-3.5 text-[18px] text-primary pointer-events-none" />
        <Icon name="expand_more" className="absolute right-2.5 top-3.5 text-[18px] text-outline pointer-events-none" />
      </div>
    </div>
  );
}

function SearchCard({ children }: { children: ReactNode }) {
  return (
    <div className="mt-space-lg w-full rounded-xl bg-surface-container-low/95 p-space-md shadow-[0_20px_40px_rgba(0,0,0,0.6),0_0_24px_rgba(212,175,55,0.08)] backdrop-blur-xl flex flex-col gap-space-sm">
      {children}
    </div>
  );
}

export default function HeroSection() {
  const [society, setSociety] = useState(SOCIETY_OPTIONS[0]);
  const [propertyType, setPropertyType] = useState(PROPERTY_TYPE_OPTIONS[0]);
  const [demandRange, setDemandRange] = useState(DEMAND_RANGE_OPTIONS[0]);

  const searchMessage = `Hello Yazdani Enterprises, I am looking for a ${propertyType} in ${society} within ${demandRange}`;

  return (
    <section id="top" className="relative w-full px-space-md pt-space-lg pb-space-xl overflow-hidden">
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

        <SearchCard>
          <div className="flex items-center justify-between pb-1">
            <span className="font-label-md text-label-md text-primary uppercase tracking-wider flex items-center gap-1">
              <Icon name="tune" className="text-[16px]" /> Society Quick Finder
            </span>
            <span className="font-label-kicker text-label-kicker text-outline uppercase">Active Inventory</span>
          </div>

          <SelectField
            id="hero-society"
            label="Society / Corridor"
            icon="location_on"
            options={SOCIETY_OPTIONS}
            value={society}
            onChange={setSociety}
          />
          <SelectField
            id="hero-property-type"
            label="Property Type"
            icon="home_pin"
            options={PROPERTY_TYPE_OPTIONS}
            value={propertyType}
            onChange={setPropertyType}
          />
          <SelectField
            id="hero-demand-range"
            label="Demand Range"
            icon="payments"
            options={DEMAND_RANGE_OPTIONS}
            value={demandRange}
            onChange={setDemandRange}
          />

          <a
            href={whatsappLink(searchMessage)}
            target="_blank"
            rel="noreferrer"
            className="mt-space-xs w-full h-12 rounded-lg bg-primary-container text-on-primary-container font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-[0_4px_16px_rgba(212,175,55,0.25)] active:scale-[0.98] font-bold"
          >
            <Icon name="search" className="text-[20px]" />
            <span>Search Verified Plots</span>
          </a>
        </SearchCard>
      </div>
    </section>
  );
}
