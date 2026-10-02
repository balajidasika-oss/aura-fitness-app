import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { api } from '../services/api';
import type { AthleteCoachConnection, AuthUser, CoachDirectoryEntry, ConnectionProfile } from '../services/api';
import { CoachConnections } from './CoachConnections';

const athlete: AuthUser = { id: 'athlete-1', name: 'Athlete', email: 'athlete@example.com', role: 'athlete' };
const coach: AuthUser = { id: 'coach-1', name: 'Coach', email: 'coach@example.com', role: 'coach' };
const coachProfile: ConnectionProfile = { id: 'coach-1', name: 'Coach One', email: 'coach@example.com' };
const coachDirectoryEntry: CoachDirectoryEntry = { id: coachProfile.id, name: coachProfile.name };

function connection(status: AthleteCoachConnection['status']): AthleteCoachConnection {
  return {
    id: 'connection-1',
    athlete: { id: athlete.id, name: athlete.name, email: athlete.email },
    coach: coachProfile,
    status,
    createdAt: '2026-09-30T00:00:00.000Z',
    updatedAt: '2026-09-30T00:00:00.000Z',
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('CoachConnections', () => {
  it('lets an athlete request an unconnected coach and then prevents a duplicate request', async () => {
    vi.spyOn(api, 'getConnectionCoaches').mockResolvedValue([coachDirectoryEntry]);
    vi.spyOn(api, 'getMyConnections')
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([connection('pending')]);
    const request = vi.spyOn(api, 'requestCoachConnection').mockResolvedValue(connection('pending'));

    render(<CoachConnections user={athlete} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Request connection' }));
    expect(await screen.findByText('Request pending')).toBeTruthy();
    expect(request).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Request connection' })).toBeNull();
    expect(screen.getByText(/Messaging and coach availability are not supported/)).toBeTruthy();
  });

  it('lets a coach accept a pending request and shows the accepted athlete', async () => {
    vi.spyOn(api, 'getMyConnections')
      .mockResolvedValueOnce([connection('pending')])
      .mockResolvedValueOnce([connection('accepted')]);
    const update = vi.spyOn(api, 'updateCoachConnection').mockResolvedValue(connection('accepted'));

    render(<CoachConnections user={coach} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(await screen.findByText('athlete@example.com')).toBeTruthy();
    expect(update).toHaveBeenCalledWith('connection-1', 'accepted');
    expect(screen.queryByRole('button', { name: 'Decline' })).toBeNull();
  });

  it('shows a visible empty state when no coaches are listed', async () => {
    vi.spyOn(api, 'getConnectionCoaches').mockResolvedValue([]);
    vi.spyOn(api, 'getMyConnections').mockResolvedValue([]);
    render(<CoachConnections user={athlete} />);
    expect(await screen.findByText('No coaches are available right now.')).toBeTruthy();
  });

  it('surfaces connection load failures with a retry action', async () => {
    vi.spyOn(api, 'getConnectionCoaches').mockRejectedValueOnce(new Error('network unavailable')).mockResolvedValue([]);
    vi.spyOn(api, 'getMyConnections').mockResolvedValue([]);
    render(<CoachConnections user={athlete} />);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });
});
