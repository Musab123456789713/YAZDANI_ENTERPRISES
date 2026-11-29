import { SOCIETIES } from '@/data/siteContent';
import { apiRequest } from '@/lib/auth';

export interface Society {
  id: number;
  name: string;
  subtitle: string;
  active_plots_label: string;
  icon_name: string;
  overview: string;
  highlights: string[];
  price_range: string;
  development_status: string;
  display_order: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export type SocietyPayload = Omit<Society, 'id' | 'created_at' | 'updated_at'>;

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function getPublicSocieties() {
  return apiRequest<Society[]>('/api/societies');
}

export function getAdminSocieties() {
  return apiRequest<Society[]>('/api/admin/societies');
}

export function createAdminSociety(payload: SocietyPayload) {
  return apiRequest<Society>('/api/admin/societies', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
}

export function updateAdminSociety(id: number, payload: SocietyPayload) {
  return apiRequest<Society>(`/api/admin/societies/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
}

export function deleteAdminSociety(id: number) {
  return apiRequest<{ ok: boolean }>(`/api/admin/societies/${id}`, { method: 'DELETE' });
}

export function societyLabel(society: Pick<Society, 'name' | 'subtitle'>): string {
  return society.subtitle ? `${society.name} (${society.subtitle})` : society.name;
}

/** Matches listing society strings such as "Gulshan-e-Room, Scheme 33" to a society name. */
export function listingMatchesSociety(listingSociety: string, societyName: string): boolean {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const listing = normalize(listingSociety);
  const name = normalize(societyName);
  if (!listing || !name) return false;
  if (listing.includes(name)) return true;

  const tokens = name.split(' ').filter((token) => token.length > 3 && token !== 'karachi');
  return tokens.length > 0 && tokens.every((token) => listing.includes(token));
}

/** Used only when the public API is unavailable. */
export const FALLBACK_SOCIETIES: Society[] = SOCIETIES.map((society, index) => {
  const [subtitle = '', activePlotsLabel = 'Verified Inventory'] = society.detail.split('•').map((part) => part.trim());
  return {
    id: -(index + 1),
    name: society.name,
    subtitle,
    active_plots_label: activePlotsLabel,
    icon_name: society.icon,
    overview:
      'Verified residential and commercial plot options are available in this corridor. Speak with our Clifton desk for the latest inventory, title scrutiny, and transfer guidance.',
    highlights: ['Verified inventory', 'Direct transfer support', 'Site visits on request'],
    price_range: 'Price on request',
    development_status: 'Details on request',
    display_order: index + 1,
    is_active: 1,
    created_at: '',
    updated_at: '',
  };
});
