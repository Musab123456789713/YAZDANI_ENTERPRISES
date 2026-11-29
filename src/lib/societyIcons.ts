export type SocietyIconName = 'building' | 'shield' | 'compass' | 'landmark' | 'map';

const CANONICAL_NAMES: Record<string, SocietyIconName> = {
  building: 'building',
  apartment: 'building',
  shield: 'shield',
  compass: 'compass',
  explore: 'compass',
  landmark: 'landmark',
  account_balance: 'landmark',
  map: 'map',
  pin: 'map',
};

export const SOCIETY_ICON_CHOICES: SocietyIconName[] = ['building', 'shield', 'compass', 'landmark', 'map'];

export const societyIconBadgeClass =
  'shrink-0 overflow-hidden flex items-center justify-center w-11 h-11 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/20';

export function normalizeSocietyIconName(value?: string | null): SocietyIconName {
  return CANONICAL_NAMES[(value ?? '').trim().toLowerCase()] ?? 'building';
}
