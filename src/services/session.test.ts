import { beforeEach, describe, expect, it } from 'vitest';
import { clearSession, getAccessToken, getSession, saveSession } from './session';

describe('session storage', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('stores and restores authenticated user state', () => {
    const session = { token: 'jwt', user: { id: 'user-1', email: 'user@example.com', name: 'User', role: 'athlete' as const } };
    saveSession(session);
    expect(getSession()).toEqual(session);
    expect(getAccessToken()).toBe('jwt');
  });

  it('discards malformed persisted session data', () => {
    sessionStorage.setItem('lifesync.session', '{bad json');
    expect(getSession()).toBeNull();
    expect(sessionStorage.getItem('lifesync.session')).toBeNull();
  });

  it('clears session on sign out', () => {
    saveSession({ token: 'jwt', user: { id: 'user-1', email: 'user@example.com', name: 'User', role: 'coach' } });
    clearSession();
    expect(getSession()).toBeNull();
  });
});
