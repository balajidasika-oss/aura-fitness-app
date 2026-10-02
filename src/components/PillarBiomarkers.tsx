import React, { useState } from 'react';
import {
  Activity,
  Heart,
  Moon,
  Plus,
  Sparkles
} from 'lucide-react';
import type { BiomarkerLog, BiologicalStateResponse } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';
import { getErrorMessage } from '../utils/errors';

interface PillarBiomarkersProps {
  logs?: BiomarkerLog[];
  bioState: BiologicalStateResponse | null;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const PillarBiomarkers: React.FC<PillarBiomarkersProps> = ({
  bioState,
  onRefresh,
  soundEnabled,
}) => {
  const [hrv, setHrv] = useState<number>(72);
  const [sleepScore, setSleepScore] = useState<number>(88);
  const [rhr, setRhr] = useState<number>(48);
  const [submitting, setSubmitting] = useState(false);

  const handleLogBiomarkers = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.logBiomarkers({
        hrv,
        sleepScore,
        restingHeartRate: rhr,
        timestamp: new Date().toISOString(),
      });

      if (soundEnabled) sounds.playCoinChime();
      alert('🧬 Biomarker telemetry ingested. Recovery battery recalculated.');
      onRefresh();
    } catch (err) {
      console.error('Failed to log biomarker metrics:', err);
      alert(`Failed to log biomarker metrics: ${getErrorMessage(err)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const currentReadiness = bioState?.readinessScore ?? 86;
  const stateLabel = bioState?.state ?? 'Optimal Sympathetic Recovery';

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto">
      {/* Hero: Biological Readiness & Oura/WHOOP telemetry */}
      <div className="glass-card-glow-rose rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center space-x-2 rounded-full bg-rose-500/10 px-3 py-1 border border-rose-500/20 mb-2">
              <Activity className="h-3.5 w-3.5 text-rose-400" />
              <span className="text-xs font-semibold tracking-wide text-rose-300 uppercase">
                AUTONOMIC READINESS & LONGEVITY
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Biomarker Telemetry Chamber
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Heart Rate Variability (HRV), sleep architecture stages, and biological age optimization.
            </p>
          </div>

          {/* Readiness Gauge */}
          <div className="bg-black/40 p-5 rounded-2xl border border-white/10 shrink-0 flex items-center space-x-6">
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Readiness Index</div>
              <div className="text-4xl font-black text-rose-400 font-mono">
                {currentReadiness} <span className="text-xs text-rose-300/80 font-normal">/ 100</span>
              </div>
            </div>
            <div className="h-10 w-[1px] bg-white/10" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Autonomic State</div>
              <div className="text-xs font-bold text-emerald-400 max-w-[140px] leading-tight">
                {stateLabel}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Biological Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* HRV Card */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
            <span>HRV (RMSSD)</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">72 <span className="text-xs text-slate-400 font-normal">ms</span></div>
          <div className="text-[11px] text-emerald-400 font-medium">↑ +8ms vs 30-day baseline</div>
        </div>

        {/* Resting Heart Rate */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
            <span>RESTING HR</span>
            <Heart className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">48 <span className="text-xs text-slate-400 font-normal">bpm</span></div>
          <div className="text-[11px] text-emerald-400 font-medium">Athletic bradycardia zone</div>
        </div>

        {/* Sleep Efficiency */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
            <span>SLEEP STAGES</span>
            <Moon className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">88 <span className="text-xs text-slate-400 font-normal">%</span></div>
          <div className="text-[11px] text-indigo-300 font-medium">1h 45m Deep • 2h 10m REM</div>
        </div>

        {/* Longevity Index */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
            <span>BIOLOGICAL AGE</span>
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400 font-mono">-4.6 <span className="text-xs text-amber-300/80 font-normal">yrs</span></div>
          <div className="text-[11px] text-amber-300 font-medium">Pace of Aging: 0.78x</div>
        </div>
      </div>

      {/* Sleep Architecture Graph / Stages Bar */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center space-x-2">
          <Moon className="h-5 w-5 text-indigo-400" />
          <span>Last Night Sleep Architecture Breakdown (7h 45m Total)</span>
        </h3>

        {/* Multi-Stage Visual Bar */}
        <div className="h-4 w-full rounded-full bg-white/10 flex overflow-hidden">
          <div className="h-full bg-indigo-700 transition-all" style={{ width: '22%' }} title="Deep Sleep 22%" />
          <div className="h-full bg-indigo-400 transition-all" style={{ width: '28%' }} title="REM Sleep 28%" />
          <div className="h-full bg-indigo-300/60 transition-all" style={{ width: '45%' }} title="Light Sleep 45%" />
          <div className="h-full bg-rose-500/80 transition-all" style={{ width: '5%' }} title="Awake 5%" />
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-mono pt-1 text-slate-300">
          <div className="flex items-center space-x-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-700" />
            <span>Deep Slow-Wave (1h 45m / 22%)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-400" />
            <span>REM Cognitive (2h 10m / 28%)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-300/60" />
            <span>Light Sleep (3h 30m / 45%)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span>Awake (20m / 5%)</span>
          </div>
        </div>
      </div>

      {/* Manual Ingestion Form */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <h3 className="text-base font-bold text-white flex items-center space-x-2">
          <Plus className="h-5 w-5 text-rose-400" />
          <span>Ingest Daily Biomarker Log</span>
        </h3>

        <form onSubmit={handleLogBiomarkers} className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">HRV (ms)</label>
            <input
              type="number"
              value={hrv}
              onChange={(e) => setHrv(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-emerald-400 focus:border-rose-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Sleep Score (1-100)</label>
            <input
              type="number"
              value={sleepScore}
              onChange={(e) => setSleepScore(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-indigo-400 focus:border-rose-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Resting HR (bpm)</label>
            <div className="flex space-x-2">
              <input
                type="number"
                value={rhr}
                onChange={(e) => setRhr(Number(e.target.value))}
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-rose-400 focus:border-rose-400 focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-5 py-2.5 text-xs font-black uppercase text-white shadow-md hover:from-rose-400 hover:to-pink-500 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {submitting ? 'Syncing...' : 'Sync'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
