import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { YogaPoseCoach } from './YogaPoseCoach';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('YogaPoseCoach', () => {
  it('shows only tested asanas with their original visual references and alignment guidance', () => {
    render(<YogaPoseCoach />);
    expect(screen.getByRole('img', { name: /Tadasana/ }).getAttribute('src')).toBe('/asanas/tadasana.svg');
    expect(screen.getByRole('heading', { name: 'Tadasana (Mountain)' })).toBeTruthy();
    expect(screen.getByText(/Both knees appear extended/)).toBeTruthy();

    fireEvent.change(screen.getByRole('combobox', { name: 'Choose an asana' }), {
      target: { value: 'virabhadrasana-ii' },
    });
    expect(screen.getByRole('img', { name: /Virabhadrasana II/ }).getAttribute('src')).toBe('/asanas/warrior-ii.svg');
    expect(screen.getByText(/One knee is bent while the other leg remains extended/)).toBeTruthy();
  });

  it('reports a specific camera permission state without starting analysis', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(new DOMException('denied', 'NotAllowedError')) },
    });
    render(<YogaPoseCoach />);
    fireEvent.click(screen.getByRole('button', { name: 'Start camera and pose correction' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Camera permission is required');
  });
});
