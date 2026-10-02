import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { AthleteCoachConnection, CoachDirectoryEntry } from '../services/api';
import type { AuthUser } from '../services/api';
import { getErrorMessage } from '../utils/errors';

interface CoachConnectionsProps {
  user: AuthUser;
}

export function CoachConnections({ user }: CoachConnectionsProps) {
  const [coaches, setCoaches] = useState<CoachDirectoryEntry[]>([]);
  const [connections, setConnections] = useState<AthleteCoachConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let coachProfiles: CoachDirectoryEntry[] = [];
      let myConnections: AthleteCoachConnection[];
      if (user.role === 'athlete') {
        [coachProfiles, myConnections] = await Promise.all([api.getConnectionCoaches(), api.getMyConnections()]);
      } else {
        myConnections = await api.getMyConnections();
      }
      setCoaches(coachProfiles);
      setConnections(myConnections);
    } catch (requestError) {
      setCoaches([]);
      setConnections([]);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  async function performAction(key: string, action: () => Promise<unknown>) {
    setActiveAction(key);
    setError(null);
    try {
      await action();
      await reload();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setActiveAction(null);
    }
  }

  const connectionByCoach = new Map(connections.map((connection) => [connection.coach.id, connection]));
  const incoming = connections.filter((connection) => connection.status === 'pending');
  const accepted = connections.filter((connection) => connection.status === 'accepted');

  return (
    <section className="mx-auto max-w-5xl space-y-6" aria-labelledby="connections-heading">
      <header>
        <h1 id="connections-heading" className="text-2xl font-black">Athlete &amp; coach connections</h1>
        <p className="mt-1 text-sm text-slate-300">
          {user.role === 'athlete'
            ? 'Discover coaches and manage your connection requests.'
            : 'Review incoming athlete requests and manage accepted connections.'}
        </p>
        <p className="mt-2 text-sm text-slate-400">Messaging and coach availability are not supported in this app.</p>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">
          <p>{error}</p>
          <button onClick={() => void reload()} className="mt-2 rounded bg-white/10 px-3 py-1.5">Retry</button>
        </div>
      )}

      {loading ? <p role="status">Loading connections…</p> : (
        <>
          {user.role === 'athlete' && (
            <section className="space-y-3" aria-labelledby="coach-directory-heading">
              <h2 id="coach-directory-heading" className="text-lg font-bold">Available coaches</h2>
              {coaches.length === 0
                ? <p className="text-sm text-slate-300">No coaches are available right now.</p>
                : <ul className="grid gap-3 md:grid-cols-2">
                  {coaches.map((coach) => {
                    const connection = connectionByCoach.get(coach.id);
                    const busy = activeAction === `request:${coach.id}`;
                    return (
                      <li key={coach.id} className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
                        <h3 className="font-semibold">{coach.name}</h3>
                        {connection?.status === 'accepted' ? <p className="mt-3 text-sm text-emerald-300">Connected</p>
                          : connection?.status === 'pending' ? (
                            <div className="mt-3 flex items-center justify-between gap-2">
                              <p className="text-sm text-amber-200">Request pending</p>
                              <button
                                disabled={activeAction !== null}
                                onClick={() => void performAction(`cancel:${connection.id}`, () => api.deleteCoachConnection(connection.id))}
                                className="rounded bg-white/10 px-3 py-1.5 text-sm disabled:opacity-50"
                              >{activeAction === `cancel:${connection.id}` ? 'Cancelling…' : 'Cancel request'}</button>
                            </div>
                          ) : connection?.status === 'rejected' ? <p className="mt-3 text-sm text-slate-400">Previously declined</p>
                            : (
                              <button
                                disabled={activeAction !== null}
                                onClick={() => void performAction(`request:${coach.id}`, () => api.requestCoachConnection(coach.id))}
                                className="mt-3 rounded-lg bg-cyan-500/20 px-3 py-2 text-sm text-cyan-100 disabled:opacity-50"
                              >{busy ? 'Sending…' : 'Request connection'}</button>
                            )}
                      </li>
                    );
                  })}
                </ul>}
            </section>
          )}

          {user.role === 'coach' && (
            <section className="space-y-3" aria-labelledby="incoming-heading">
              <h2 id="incoming-heading" className="text-lg font-bold">Incoming requests</h2>
              {incoming.length === 0
                ? <p className="text-sm text-slate-300">No pending athlete requests.</p>
                : <ul className="space-y-3">{incoming.map((connection) => (
                  <li key={connection.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
                    <div>
                      <h3 className="font-semibold">Athlete connection request</h3>
                      <p className="text-sm text-slate-400">Pending review · {new Date(connection.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        disabled={activeAction !== null}
                        onClick={() => void performAction(`accept:${connection.id}`, () => api.updateCoachConnection(connection.id, 'accepted'))}
                        className="rounded bg-emerald-500/20 px-3 py-2 text-sm text-emerald-100 disabled:opacity-50"
                      >{activeAction === `accept:${connection.id}` ? 'Accepting…' : 'Accept'}</button>
                      <button
                        disabled={activeAction !== null}
                        onClick={() => void performAction(`reject:${connection.id}`, () => api.updateCoachConnection(connection.id, 'rejected'))}
                        className="rounded bg-white/10 px-3 py-2 text-sm disabled:opacity-50"
                      >{activeAction === `reject:${connection.id}` ? 'Declining…' : 'Decline'}</button>
                    </div>
                  </li>
                ))}</ul>}
            </section>
          )}

          <section className="space-y-3" aria-labelledby="connected-heading">
            <h2 id="connected-heading" className="text-lg font-bold">{user.role === 'athlete' ? 'My connections and requests' : 'Connected athletes'}</h2>
            {user.role === 'athlete' ? (
              connections.length === 0
                ? <p className="text-sm text-slate-300">No connection history yet.</p>
                : <ul className="space-y-3">{connections.map((connection) => {
                const counterpart = user.role === 'athlete' ? connection.coach : connection.athlete;
                const isPendingAthleteRequest = user.role === 'athlete' && connection.status === 'pending';
                const isRejectedAthleteRequest = user.role === 'athlete' && connection.status === 'rejected';
                if (connection.status === 'accepted') {
                  return (
                    <li key={connection.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
                      <div><h3 className="font-semibold">{counterpart.name}</h3><p className="text-sm text-slate-400">{counterpart.email} · Connected</p></div>
                      <button
                        disabled={activeAction !== null}
                        onClick={() => void performAction(`disconnect:${connection.id}`, () => api.deleteCoachConnection(connection.id))}
                        className="rounded bg-white/10 px-3 py-2 text-sm disabled:opacity-50"
                      >{activeAction === `disconnect:${connection.id}` ? 'Disconnecting…' : 'Disconnect'}</button>
                    </li>
                  );
                }
                if (isPendingAthleteRequest || isRejectedAthleteRequest) {
                  return (
                    <li key={connection.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
                      <div><h3 className="font-semibold">{isPendingAthleteRequest ? 'Connection request' : 'Previous request'}</h3><p className="text-sm text-slate-400">{isPendingAthleteRequest ? 'Pending' : 'Declined'}</p></div>
                      {isPendingAthleteRequest && <button
                        disabled={activeAction !== null}
                        onClick={() => void performAction(`cancel:${connection.id}`, () => api.deleteCoachConnection(connection.id))}
                        className="rounded bg-white/10 px-3 py-2 text-sm disabled:opacity-50"
                      >{activeAction === `cancel:${connection.id}` ? 'Cancelling…' : 'Cancel request'}</button>}
                    </li>
                  );
                }
                return null;
              })}</ul>
            ) : (
              accepted.length === 0
                ? <p className="text-sm text-slate-300">No athletes are connected yet.</p>
                : <ul className="space-y-3">{accepted.map((connection) => (
                  <li key={connection.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
                    <div><h3 className="font-semibold">{connection.athlete.name}</h3><p className="text-sm text-slate-400">{connection.athlete.email}</p></div>
                    <button
                      disabled={activeAction !== null}
                      onClick={() => void performAction(`disconnect:${connection.id}`, () => api.deleteCoachConnection(connection.id))}
                      className="rounded bg-white/10 px-3 py-2 text-sm disabled:opacity-50"
                    >{activeAction === `disconnect:${connection.id}` ? 'Disconnecting…' : 'Disconnect'}</button>
                  </li>
                ))}</ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}
