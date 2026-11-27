export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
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

export function signUp(fullName: string, email: string, password: string, inviteCode: string) {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ full_name: fullName, email, password, invite_code: inviteCode }),
  });
}

export function signOut() {
  return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export function getAuthenticatedUser() {
  return request<AuthResponse>('/api/auth/me');
}
