import type { PlotFilter } from '../data/siteContent';

export type DemandUnit = 'Lac' | 'Cr';

interface Price {
  price_pkr: number;
  price_display: string;
}

function extractNumericAmount(amount: number | string): number | null {
  if (typeof amount === 'number') {
    return Number.isFinite(amount) && amount >= 0 ? amount : null;
  }

  const trimmed = amount.trim();
  if (!trimmed || trimmed.startsWith('-')) return null;

  const match = trimmed.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  if (!match) return null;

  const value = Number(match[0]);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function embeddedUnit(amount: number | string): DemandUnit | null {
  if (typeof amount !== 'string') return null;
  if (/\b(crore|cr)\b/i.test(amount)) return 'Cr';
  if (/\b(lakh|lac|lak)\b/i.test(amount)) return 'Lac';
  return null;
}

function multiplierFor(unit: DemandUnit): number {
  return unit === 'Cr' ? 10_000_000 : 100_000;
}

/** Parses an admin demand amount or a free-form PKR value into numeric rupees. */
export function parseAmountToPkr(amount: number | string, unit: DemandUnit): number | null {
  const value = extractNumericAmount(amount);
  if (value === null) return null;

  const hasExplicitUnit = typeof amount === 'string' && /\b(crore|cr|lakh|lac|lak)\b/i.test(amount);
  if (!hasExplicitUnit && value >= 1_000_000) return value;

  return value * multiplierFor(embeddedUnit(amount) ?? unit);
}

function amountForDisplay(amount: number | string): number | null {
  return extractNumericAmount(amount);
}

/** Returns the canonical label used in D1 and on public cards. */
export function formatPriceDisplay(amount: number | string, unit: DemandUnit): string {
  const value = amountForDisplay(amount);
  if (value === null) return '';

  const displayUnit = embeddedUnit(amount) ?? unit;
  const hasExplicitUnit = typeof amount === 'string' && /\b(crore|cr|lakh|lac|lak)\b/i.test(amount);
  if (!hasExplicitUnit && value >= 1_000_000) return `PKR ${Number(value.toFixed(2))}`;

  return `PKR ${Number(value.toFixed(2))} ${displayUnit}`;
}

/** Computes both D1 price fields from one client-provided amount. */
export function computePrice(amount: number | string, unit: DemandUnit): Price | null {
  const pricePkr = parseAmountToPkr(amount, unit);
  if (pricePkr === null) return null;
  return { price_pkr: pricePkr, price_display: formatPriceDisplay(amount, unit) };
}

/** Removes parenthetical labels and punctuation from society names. */
export function normalizeSocietyKey(value: string): string {
  return value
    .replace(/\([^)]*\)/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Matches Quick Finder labels such as "Gulshan-e-Room (Scheme 33)" to a property. */
export function propertyMatchesSociety(
  property: { society_name: string; corridor?: string },
  societyName: string,
): boolean {
  const target = normalizeSocietyKey(societyName);
  if (!target) return false;

  const candidates = [property.society_name, property.corridor ?? '']
    .map(normalizeSocietyKey)
    .filter(Boolean);
  if (candidates.length === 0) return false;

  if (candidates.some((candidate) => candidate.includes(target) || target.includes(candidate))) {
    return true;
  }

  const tokens = target.split(' ').filter((token) => token.length > 3 && token !== 'karachi');
  if (tokens.length === 0) return false;

  return candidates.some((candidate) => tokens.every((token) => candidate.includes(token)));
}

/** Applies one of the three existing public plot chips without a dedicated DB column. */
export function propertyMatchesPlotFilter(
  property: {
    plot_size: string;
    property_type: string;
    features: string[];
    location_details?: string;
  },
  filter: PlotFilter | 'all',
): boolean {
  if (filter === 'all') return true;

  if (filter === 'compact') {
    const match = property.plot_size.match(/\d+(?:\.\d+)?/);
    if (!match) return false;
    const size = Number(match[0]);
    return Number.isFinite(size) && size >= 120 && size <= 500;
  }

  if (filter === 'commercial') {
    return property.property_type.trim().toLowerCase() === 'commercial plot';
  }

  const haystack = [...property.features, property.location_details ?? '']
    .join(' ')
    .toLowerCase();
  return haystack.includes('corner') || haystack.includes('park');
}
