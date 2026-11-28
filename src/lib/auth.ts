export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

export interface ManagedUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface AuthResponse {
  user: AuthUser;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, { credentials: 'include', ...init });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : 'Something went wrong. Please try again.';
    throw new Error(message);
  }

  return data as T;
}

export function signIn(email: string, password: string) {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function signUp(fullName: string, email: string, password: string) {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ full_name: fullName, email, password }),
  });
}

export function requestPasswordReset(email: string) {
  return request<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token: string, password: string, confirmPassword: string) {
  return request<{ ok: boolean; message: string }>('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password, confirmPassword }),
  });
}

export function signOut() {
  return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export function getAuthenticatedUser() {
  return request<AuthResponse>('/api/auth/me');
}

export function getAdminUsers() {
  return request<ManagedUser[]>('/api/admin/users');
}

export function updateAdminUser(id: number, changes: { role?: 'admin' | 'editor'; is_active?: 0 | 1 }) {
  return request<ManagedUser>(`/api/admin/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });
}

export function deleteAdminUser(id: number) {
  return request<{ ok: boolean }>(`/api/admin/users/${id}`, { method: 'DELETE' });
}
