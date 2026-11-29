import { apiRequest } from './auth';
import { LISTINGS, type DemandInput } from '../data/siteContent';
import {
  computePrice,
  parseAmountToPkr,
  propertyMatchesSociety,
  type DemandUnit,
} from './propertyFormat';

export type PropertyStatus = 'Available' | 'Reserved' | 'Sold';

export interface Property {
  id: number;
  title: string;
  society_id: number | null;
  society_name: string;
  corridor: string;
  property_type: string;
  plot_size: string;
  price_display: string;
  price_pkr: number;
  demand_unit: DemandUnit;
  status: PropertyStatus;
  is_verified: number;
  is_featured: number;
  location_details: string;
  description: string;
  features: string[];
  image_url: string;
  cloudinary_public_id: string;
  gallery_urls: string[];
  created_at: string;
  updated_at: string;
}

export interface PropertyWrite {
  title: string;
  society_id: number | null;
  society_name: string;
  corridor?: string;
  property_type: string;
  plot_size?: string;
  price_amount: number | string;
  demand_unit: DemandUnit;
  status?: PropertyStatus;
  is_verified?: 0 | 1;
  is_featured?: 0 | 1;
  location_details?: string;
  description?: string;
  features?: string[];
  image_url?: string;
  cloudinary_public_id?: string;
  gallery_urls?: string[];
}

export type PropertyFilters = Partial<{
  society: string;
  type: string;
  maxPricePkr: number;
  demand: string;
  status: PropertyStatus;
  search: string;
}>;

export interface ListingFilterSelection {
  society: string;
  type: string;
  maxPricePkr?: number;
}

/** Applies the active listing filters to either live API rows or offline fallback rows. */
export function filterProperties(properties: Property[], filters: ListingFilterSelection): Property[] {
  const society = filters.society.trim();
  const type = filters.type.trim().toLowerCase();
  const maxPricePkr = filters.maxPricePkr;

  return properties.filter((property) => {
    if (society && !propertyMatchesSociety(property, society)) return false;
    if (type && property.property_type.trim().toLowerCase() !== type) return false;
    if (typeof maxPricePkr === 'number' && Number.isFinite(maxPricePkr) && property.price_pkr > maxPricePkr) {
      return false;
    }
    return true;
  });
}

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
}

export interface QuickFinderSelection {
  society: string;
  propertyType?: string;
  demand?: DemandInput;
}

function buildQuery(filters: PropertyFilters = {}): string {
  const params = new URLSearchParams();
  const values: [string, string | number | undefined][] = [
    ['society', filters.society],
    ['type', filters.type],
    ['maxPricePkr', filters.maxPricePkr],
    ['demand', filters.demand],
    ['status', filters.status],
    ['search', filters.search],
  ];
  for (const [key, value] of values) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function getPublicProperties(filters: PropertyFilters = {}): Promise<Property[]> {
  return apiRequest<Property[]>(`/api/properties${buildQuery(filters)}`);
}

export function getAdminProperties(): Promise<Property[]> {
  return apiRequest<Property[]>('/api/admin/properties');
}

export function createAdminProperty(property: PropertyWrite): Promise<Property> {
  return apiRequest<Property>('/api/admin/properties', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(property),
  });
}

export function updateAdminProperty(id: number, changes: Partial<PropertyWrite>): Promise<Property> {
  return apiRequest<Property>(`/api/admin/properties/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });
}

export function deleteAdminProperty(id: number): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/admin/properties/${id}`, { method: 'DELETE' });
}

export function uploadPropertyImage(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/properties/upload');
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || !onProgress) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onerror = () => reject(new Error('Unable to upload the image. Please try again.'));
    xhr.onload = () => {
      let data: unknown = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = null;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const error =
          data &&
          typeof data === 'object' &&
          'error' in data &&
          typeof data.error === 'string' &&
          data.error.trim()
            ? data.error.trim()
            : `Upload failed (${xhr.status}).`;
        reject(new Error(error));
        return;
      }

      if (!data || typeof data !== 'object') {
        reject(new Error('The upload response was invalid. Please try again.'));
        return;
      }

      onProgress?.(100);
      resolve(data as CloudinaryUploadResult);
    };

    const form = new FormData();
    form.append('file', file, file.name);
    xhr.send(form);
  });
}

function fallbackForListing(listing: (typeof LISTINGS)[number], index: number): Property {
  const price = computePrice(listing.price, 'Cr');
  const [societyName, corridor = ''] = listing.society.split(/,\s*/);
  const propertyType = listing.filters.includes('commercial') ? 'Commercial Plot' : 'Residential Plot';
  const features = [listing.detailLabel, listing.highlight, listing.chip.label].filter(Boolean);
  const now = '2026-01-01 00:00:00';

  return {
    id: -(index + 1),
    title: listing.title,
    society_id: null,
    society_name: societyName.trim(),
    corridor: corridor.trim(),
    property_type: propertyType,
    plot_size: listing.areaLabel,
    price_display: listing.price,
    price_pkr: price?.price_pkr ?? parseAmountToPkr(listing.price, 'Cr') ?? 0,
    demand_unit: 'Cr',
    status: 'Available',
    is_verified: listing.chip.tone === 'legal' ? 1 : 0,
    is_featured: index === 0 ? 1 : 0,
    location_details: listing.detailLabel,
    description: listing.highlight,
    features,
    image_url: listing.image,
    cloudinary_public_id: '',
    gallery_urls: [],
    created_at: now,
    updated_at: now,
  };
}

export const FALLBACK_PROPERTIES: Property[] = LISTINGS.map(fallbackForListing);

export function propertyToWhatsappMessage(property: Property): string {
  const lines = [
    `Assalam-o-Alaikum! I am interested in ${property.title}.`,
    `Society: ${property.society_name}${property.corridor ? `, ${property.corridor}` : ''}`,
  ];
  if (property.plot_size) lines.push(`Size: ${property.plot_size}`);
  if (property.price_display) lines.push(`Demand: ${property.price_display}`);
  if (property.location_details) lines.push(`Location: ${property.location_details}`);
  if (property.features.length > 0) lines.push(`Features: ${property.features.join(', ')}`);
  lines.push('Please share complete details and site-visit options.');
  return lines.join('\n');
}
