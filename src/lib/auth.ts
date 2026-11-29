export type UserRole = 'admin' | 'user';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
}

export interface ManagedUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface AuthResponse {
  user: AuthUser;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, { credentials: 'include', ...init });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }

  const text = await response.text().catch(() => '');
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Non-JSON bodies are reported with their raw text below.
  }

  if (!response.ok) {
    if (
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof data.error === 'string' &&
      data.error.trim()
    ) {
      throw new Error(data.error.trim());
    }
    const snippet = text.trim().replace(/\s+/g, ' ').slice(0, 200);
    throw new Error(
      snippet
        ? `Request failed (${response.status}): ${snippet}`
        : `Request failed (${response.status} ${response.statusText}).`
    );
  }

  if (!data) {
    throw new Error('The server returned an empty or invalid response. Please try again.');
  }

  return data as T;
}

export function signIn(email: string, password: string) {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function signUp(fullName: string, email: string, password: string) {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ full_name: fullName, email, password }),
  });
}

export function requestPasswordReset(email: string) {
  return apiRequest<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token: string, password: string, confirmPassword: string) {
  return apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password, confirmPassword }),
  });
}

export function signOut() {
  return apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export function getAuthenticatedUser() {
  return apiRequest<AuthResponse>('/api/auth/me');
}

export function getAdminUsers() {
  return apiRequest<ManagedUser[]>('/api/admin/users');
}

export function updateAdminUser(id: number, changes: { role?: UserRole; is_active?: 0 | 1 }) {
  return apiRequest<ManagedUser>(`/api/admin/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });
}

export function deleteAdminUser(id: number) {
  return apiRequest<{ ok: boolean }>(`/api/admin/users/${id}`, { method: 'DELETE' });
}
