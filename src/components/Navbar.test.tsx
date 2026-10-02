import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Navbar } from './Navbar';
import type { AuthUser } from '../services/api';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('connections navigation', () => {
  it.each([
    [{ id: 'athlete-1', name: 'Athlete', email: 'athlete@example.com', role: 'athlete' }, 'Coaches'],
    [{ id: 'coach-1', name: 'Coach', email: 'coach@example.com', role: 'coach' }, 'Athletes'],
  ] as const)('exposes the role-appropriate connection page for %s', (user, label) => {
    const navigate = vi.fn();
    render(
      <Navbar
        activeTab="today"
        setActiveTab={navigate}
        user={user as AuthUser}
        wallet={null}
        soundEnabled={false}
        setSoundEnabled={vi.fn()}
        onOpenOmniBar={vi.fn()}
        onLogout={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(navigate).toHaveBeenCalledWith('connections');
  });
});
