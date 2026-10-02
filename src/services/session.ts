import type { AuthUser } from './api';

export interface UserSession {
  token: string;
  user: AuthUser;
}

const SESSION_KEY = 'lifesync.session';

export function getSession(): UserSession | null {
  const serialized = window.sessionStorage.getItem(SESSION_KEY);
  if (!serialized) return null;

  try {
    const value: unknown = JSON.parse(serialized);
    if (
      value && typeof value === 'object'
      && 'token' in value && typeof value.token === 'string' && value.token.length > 0
      && 'user' in value && value.user && typeof value.user === 'object'
      && 'id' in value.user && typeof value.user.id === 'string'
      && 'email' in value.user && typeof value.user.email === 'string'
      && 'name' in value.user && typeof value.user.name === 'string'
      && 'role' in value.user && (value.user.role === 'athlete' || value.user.role === 'coach')
    ) {
      return value as UserSession;
    }
  } catch {
    // Invalid local session data is discarded below.
  }

  window.sessionStorage.removeItem(SESSION_KEY);
  return null;
}

export function saveSession(session: UserSession): void {
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  window.sessionStorage.removeItem(SESSION_KEY);
}

export function getAccessToken(): string | null {
  return getSession()?.token ?? null;
}
