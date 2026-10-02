import { useState } from 'react';
import { api } from '../services/api';
import type { AuthResponse } from '../services/api';
import { getErrorMessage } from '../utils/errors';

interface AuthScreenProps {
  onAuthenticated: (result: AuthResponse) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = mode === 'login'
        ? await api.login({ email, password })
        : await api.register({ email, password, name });
      if (
        !result.token
        || !result.user?.id
        || !result.user.email
        || typeof result.user.name !== 'string'
        || (result.user.role !== 'athlete' && result.user.role !== 'coach')
      ) {
        throw new Error('Authentication response did not include a valid user role and session.');
      }
      onAuthenticated(result);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto mt-16 max-w-md rounded-3xl border border-white/10 bg-slate-950/80 p-8 shadow-2xl">
      <h1 className="text-2xl font-black text-white">LifeSync</h1>
      <p className="mt-2 text-sm text-slate-300">Sign in to continue to your private workspace.</p>
      <div className="mt-6 flex gap-2" role="group" aria-label="Account access">
        <button type="button" aria-pressed={mode === 'login'} onClick={() => setMode('login')} className="rounded-lg bg-white/10 px-3 py-2 text-sm">Sign in</button>
        <button type="button" aria-pressed={mode === 'register'} onClick={() => setMode('register')} className="rounded-lg bg-white/10 px-3 py-2 text-sm">Create account</button>
      </div>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {mode === 'register' && (
          <label className="block text-sm text-slate-200">
            Name
            <input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white" />
          </label>
        )}
        <label className="block text-sm text-slate-200">
          Email
          <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white" />
        </label>
        <label className="block text-sm text-slate-200">
          Password
          <input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white" />
        </label>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <button disabled={submitting} className="w-full rounded-xl bg-cyan-500 px-4 py-3 font-bold text-slate-950 disabled:opacity-50">
          {submitting ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>
    </main>
  );
}
