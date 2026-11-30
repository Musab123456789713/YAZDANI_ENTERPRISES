import { apiRequest } from './auth';

export type InquiryStatus = 'New' | 'Contacted' | 'Visit Scheduled' | 'Closed';

export interface Inquiry {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  message: string;
  property_id: number | null;
  property_title: string;
  society_id: number | null;
  society_name: string;
  source: string;
  status: InquiryStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface InquiryFilters {
  status?: InquiryStatus | 'All';
  search?: string;
}

export interface PublicInquiryInput {
  full_name: string;
  email?: string;
  phone?: string;
  message?: string;
  property_id?: number | null;
  property_title?: string;
  society_id?: number | null;
  society_name?: string;
  source?: string;
}

export interface InquiryChanges {
  status?: InquiryStatus;
  admin_notes?: string;
}

function buildQuery(filters: InquiryFilters = {}): string {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'All') params.set('status', filters.status);
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function getAdminInquiries(filters: InquiryFilters = {}): Promise<Inquiry[]> {
  return apiRequest<Inquiry[]>(`/api/admin/inquiries${buildQuery(filters)}`);
}

export function updateAdminInquiry(id: number, changes: InquiryChanges): Promise<Inquiry> {
  return apiRequest<Inquiry>(`/api/admin/inquiries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });
}

export function deleteAdminInquiry(id: number): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
}

export function submitInquiry(payload: PublicInquiryInput): Promise<Inquiry> {
  return apiRequest<Inquiry>('/api/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
