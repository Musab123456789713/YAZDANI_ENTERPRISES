import type { Property } from './properties';

/** Converts a stored price back to the admin's amount input without rounding away precision. */
export function amountForForm(property: Property): string {
  const divisor = property.demand_unit === 'Cr' ? 10_000_000 : 100_000;
  return String(property.price_pkr / divisor);
}

/** Parses the admin's one-URL-per-line gallery textarea into a clean URL list. */
export function galleryUrlsFromText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
