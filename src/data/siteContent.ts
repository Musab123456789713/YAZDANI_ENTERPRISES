export const CONTACT = {
  whatsappNumber: '923001234567',
  phoneHref: 'tel:+923001234567',
  phoneDisplay: '+92 300 1234567',
  email: 'advisory@yazdanienterprises.com',
  conciergeEmail: 'concierge@yazdani.pk',
} as const;

export const whatsappLink = (message?: string) =>
  `https://wa.me/${CONTACT.whatsappNumber}${message ? `?text=${encodeURIComponent(message)}` : ''}`;

export const IMAGES = {
  heroBackdrop:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCSwxPBECQwCspUsBQ6qN2byeuAqFPy6U5ai_7nP7_6YSiW1sjJAKeTzvQTLZKCaA4OWq4DvqVGWwRWD0hwKu6rplzWRerv_fUks_QxsVQoL9J9oMJtFJhyKpSWY8HRjJpyUp690mST95qq1Dtwfdb7TXpL-QxoDLoPvuwh66e4bveVre2k8X8IK_UvySkHw1vVmidHyicrTrpHuswYOxNHx-NvqN2jf3_wmfRfowZz',
  logo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCiBfjPSqufLdobT2zACdXule85TueUBBmzLZQFNeljvWEU8FW8Xl0-eYRdsJLmV2cRVuFWvyIDuBdK3DOZ8ixrkk392-Slo4jRDBlzjmC77On7K0uW8h4TAxHlMsGWPQS4cBm-CCg__VX9hzlr-TvedvtREozZeltInWodI4whJ4VwiOk6H9kQdsSHtA19B_UaTu7guTYlDZy7WobdLonaXQVPG6DnGYkFnKbsrCKgJg1a1dg72py6-A',
  footerLogo:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAt0if5WG286707BkV5c_-LHt2rPefH4MeU9TvKIuPqGibPnkkn2-xhsa-aSuHOxfq2EInIH26IX3_vQh1Odq0twGQ1S9j6lnaU5bb870IBjxvCQ-uIWDcjg48HmulLyF5T8HVX9xCb9KJPLYaA_GRilNQdZjKrKQDQCFXNnVDVf47A4A4fJrtIk0bSUTo20CBn1U0IGkdEwJoFj-YOxhL4TaIcUAjZ7HhX-8WXdB_21ru4MV3iyg6LxA',
};

export const TRUST_ITEMS = [
  { icon: 'verified', title: 'Verified Listings', subtitle: '100% Leased & Demarcated' },
  { icon: 'shield', title: 'Trusted Deals', subtitle: 'Direct Transfer Protocol' },
  { icon: 'explore', title: 'Prime Locations', subtitle: 'High-ROI Growth Belts' },
  { icon: 'support_agent', title: 'Dedicated Support', subtitle: 'Site Visits on WhatsApp' },
];

export type PlotFilter = 'compact' | 'commercial' | 'corner';

export const PLOT_FILTERS: { id: 'all' | PlotFilter; label: string }[] = [
  { id: 'all', label: 'All Plots' },
  { id: 'compact', label: '120 - 500 Sq Yds' },
  { id: 'commercial', label: 'Commercial Belts' },
  { id: 'corner', label: 'Park & Corner' },
];

export type ChipTone = 'legal' | 'hot' | 'commercial' | 'exclusive';

export interface Listing {
  id: string;
  image: string;
  society: string;
  title: string;
  areaLabel: string;
  detailIcon: string;
  detailLabel: string;
  highlight: string;
  price: string;
  chip: { icon: string; label: string; tone: ChipTone };
  filters: PlotFilter[];
  inquiry: string;
}

export const LISTINGS: Listing[] = [
  {
    id: 'falcon-sector-b',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAbqUm1ODvq6VpRFu4SDUi7Vjw9haRg-okmZc_5Ix3CXU_ZhmNWrV0C8Aub068GzbdH_8G-GSGKdzbV_j-sNNNSdIQ-chON3snhvCQ9ssyBGXnngcp8HZCrQjkkNH53H8y-Et83jy1vYKTguzrsdXd13CLv7XltW1VXgnF_Z9d_4UL7kcL1w_tILOnT0ulC9IX71aLXZ0frvpy_990z4rPpzAd1KAq90KUR1e-acepi',
    society: 'Falcon Complex, Malir',
    title: 'Prime Residential Plot (Sector B)',
    areaLabel: '500 Sq. Yds',
    detailIcon: 'flag',
    detailLabel: '40 ft Road',
    highlight: 'Ready Possession',
    price: 'PKR 4.85 Cr',
    chip: { icon: 'gavel', label: '100% Leased', tone: 'legal' },
    filters: ['compact'],
    inquiry: 'Inquiry Falcon Complex 500 SqYds',
  },
  {
    id: 'gulshan-west-open',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAe4FLnutDn1_TC9SG2LnGaUnP900oxfq3pfn6npdCLi1jGFDyf9ldT4mk-lxgLwWY0McxpgztpzpjjwVUYh8Y_W7iVeFl-QbwJkgcK8mPmfrF0PFW9YBqLsK5Iwu6g1mYUra_GSwEyYYm7vEIqmYuZPiV7YUWeYByP0Z9zHXEPQiUjXhfxHIxAzLMXYHWWI_u5hrMboylfka2jnlYupmOwACPiSJWKRdcvlT8lbKOC',
    society: 'Gulshan-e-Room, Scheme 33',
    title: 'West Open Residential Plot',
    areaLabel: '250 Sq. Yds',
    detailIcon: 'wb_sunny',
    detailLabel: 'West Open',
    highlight: 'Near Masjid & Park',
    price: 'PKR 1.95 Cr',
    chip: { icon: 'local_fire_department', label: 'Hot Deal', tone: 'hot' },
    filters: ['compact', 'corner'],
    inquiry: 'Inquiry Gulshan e Room 250 SqYds',
  },
  {
    id: 'bahria-jinnah-avenue',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD7fKXXgKIDtjS14HX5J2y0Q9Rj-b_3ZEZ1-98UZ73613TiG-iWBI-HNm4MXXGzjLso-47jtpHTVCHAdNASxYBhSkpyyoge-fG-rAheWzlqhEjD3GbRy9hKKMqtdO1vH3Gd9DQt82csROk54suJait1mCBEYUThJj0w_lCNwFzbp41LZ-7hfkMnOULicc9eZ9ZjkZrHMMob2IuoInubykrVVQ4MdCY5S7DjH95WRayU',
    society: 'Bahria Town Karachi',
    title: 'Jinnah Avenue Commercial Boulevard',
    areaLabel: '200 Sq. Yds',
    detailIcon: 'domain',
    detailLabel: 'G+8 Approved',
    highlight: 'Immediate Rental ROI',
    price: 'PKR 6.20 Cr',
    chip: { icon: 'storefront', label: 'Commercial', tone: 'commercial' },
    filters: ['compact', 'commercial'],
    inquiry: 'Inquiry Bahria Commercial 200 SqYds',
  },
  {
    id: 'dck-sector-3-golf',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDhBewSXFKqoM1t3UaQRhEvupnhRxCKCR0X5YPEaxzgggy_P-Mbb3H4pnt6fhgyN_85om7J2W280qyIkerVZnYhLH5CtQWSt02l8d3WnEbVO_73M55rEF13fBNlnMLnThyPgYRKI3BKjBGMdPu0VT9_ZzMYi41U36sphGfAUQ3GRWhWJ3K7pfd7DfqJ_pqZQN0ol3K7FbnBGJ6NvCCTWfaAZbWgmyTC0M_8VjQ2uBOS',
    society: 'DHA City Karachi (DCK)',
    title: 'Executive Estate Golf Facing Plot',
    areaLabel: '1000 Sq. Yds',
    detailIcon: 'sports_golf',
    detailLabel: 'Sector 3 Green',
    highlight: 'Direct Transfer',
    price: 'PKR 8.50 Cr',
    chip: { icon: 'star', label: 'Exclusive', tone: 'exclusive' },
    filters: [],
    inquiry: 'Inquiry DCK Sector 3 1000 SqYds',
  },
];

export const SOCIETIES = [
  { icon: 'apartment', name: 'Gulshan-e-Room', detail: 'Scheme 33 • 180+ Active Plots' },
  { icon: 'military_tech', name: 'Falcon Complex', detail: 'PAF Malir Cantt • 95+ Plots' },
  { icon: 'location_city', name: 'Bahria Town Karachi (BTK)', detail: 'M-9 Highway • 340+ Plots' },
  { icon: 'account_balance', name: 'DHA City Karachi (DCK)', detail: 'Sector 1-17 • 210+ Plots' },
  { icon: 'map', name: 'Scheme 33 & Cantt Belts', detail: 'Saadi Town, ASF & Lawyers • 150+ Plots' },
];

export const SOCIETY_OPTIONS = [
  'Gulshan-e-Room (Scheme 33)',
  'Falcon Complex (Malir Cantt)',
  'Bahria Town Karachi (BTK)',
  'DHA City Karachi (DCK)',
  'Emaar Crescent Bay (DHA 8)',
];

export const PROPERTY_TYPE_OPTIONS = ['Residential Plot', 'Commercial Plot', 'Plot File', 'Farmhouse'];

export interface DemandInput {
  amount: string;
  unit: 'Lac' | 'Cr';
}

/** Parse free-form PKR amounts such as "1.5 Cr", "85 Lac" or "85000000". */
export function parseBudgetToPkr(value: string): number | null {
  const normalized = value.trim().toLowerCase().replace(/,/g, '');
  if (!normalized) return null;

  const match = normalized.match(/(\d+(?:\.\d+)?)\s*(crore|cr|lakh|lac|lak|million|m|k)?/);
  if (!match) return null;

  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const unit = match[2] ?? '';
  if (unit.startsWith('cr')) return amount * 10_000_000;
  if (unit.startsWith('la')) return amount * 100_000;
  if (unit === 'm' || unit === 'million') return amount * 1_000_000;
  if (unit === 'k') return amount * 1_000;
  return amount;
}

export function demandToPkr(demand: DemandInput): number | null {
  return parseBudgetToPkr(`${demand.amount.trim()} ${demand.unit}`);
}

export function demandToLabel(demand: DemandInput): string {
  const amount = demand.amount.trim();
  if (!amount) return 'your budget range';
  return /(?:cr|crore|lac|lakh|\bk\b|\bm\b)/i.test(amount) ? `PKR ${amount}` : `PKR ${amount} ${demand.unit}`;
}

export function getListingPricePkr(price: string): number | null {
  return parseBudgetToPkr(price);
}

export const FOOTER_SOCIETIES = [
  'DHA Phases 1–8',
  'Clifton Blocks 1–9',
  'Emaar Crescent Bay',
  'Falcon Complex',
  'Bahria Town (BTK)',
  'DHA City (DCK)',
  'Scheme 33',
];

export const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Properties', href: '#listings' },
  { label: 'Societies', href: '#societies' },
  { label: 'About Us', href: '#legal' },
  { label: 'Contact', href: '#tour' },
];
