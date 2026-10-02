import React, { useState, useEffect } from 'react';
import {
  Dumbbell,
  RotateCcw,
  CheckCircle2,
  Trophy,
  Flame,
  Plus
} from 'lucide-react';
import type { WorkoutStateResponse } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';
import { getErrorMessage } from '../utils/errors';

interface PillarWorkoutProps {
  workout: WorkoutStateResponse | null;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const PillarWorkout: React.FC<PillarWorkoutProps> = ({
  workout,
  onRefresh,
  soundEnabled,
}) => {
  // Active Set Entry State
  const [exerciseName, setExerciseName] = useState('Incline Dumbbell Press');
  const [weightKg, setWeightKg] = useState<number>(42);
  const [reps, setReps] = useState<number>(8);
  const [rpe, setRpe] = useState<number>(8.5);
  const [submitting, setSubmitting] = useState(false);

  // Live Rest Timer State
  const [restSeconds, setRestSeconds] = useState<number>(90);
  const [restTimeLeft, setRestTimeLeft] = useState<number>(90);
  const [isRestRunning, setIsRestRunning] = useState(false);

  useEffect(() => {
    if (!isRestRunning) return undefined;
    if (restTimeLeft === 0) {
      const timeout = window.setTimeout(() => {
        setIsRestRunning(false);
        if (soundEnabled) sounds.playRestFinish();
      }, 0);
      return () => window.clearTimeout(timeout);
    }
    const interval = window.setInterval(() => {
      setRestTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRestRunning, restTimeLeft, soundEnabled]);

  const startRestTimer = (seconds: number) => {
    setRestSeconds(seconds);
    setRestTimeLeft(seconds);
    setIsRestRunning(true);
    if (soundEnabled) sounds.playStakeDeploy();
  };

  const handleLogSet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.logWorkoutSet({
        exercise: exerciseName.trim(),
        weightKg,
        reps,
        rpe,
      });

      if (soundEnabled) sounds.playSetLogged();
      startRestTimer(90);
      onRefresh();
    } catch (err) {
      console.error('Failed to log workout set:', err);
      alert(`Failed to log workout set: ${getErrorMessage(err)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const currentVolume = workout?.currentVolumeTonnage ?? 14250;
  const currentSets = workout?.setsCompleted ?? 16;
  const volumePR = 16800;
  const volumeProgress = Math.min(100, Math.round((currentVolume / volumePR) * 100));

  const exercisePresets = [
    'Barbell Back Squat',
    'Incline Dumbbell Press',
    'Neutral Grip Weighted Pull-Up',
    'Romanian Deadlift',
    'Overhead Barbell Press',
    'Cable Lateral Raise',
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto">
      {/* Hero: Hypertrophy & Progressive Overload Engine */}
      <div className="glass-card-glow-indigo rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center space-x-2 rounded-full bg-indigo-500/10 px-3 py-1 border border-indigo-500/20 mb-2">
              <Dumbbell className="h-3.5 w-3.5 text-indigo-400" />
              <span className="text-xs font-semibold tracking-wide text-indigo-300 uppercase">
                PROGRESSIVE OVERLOAD & VOLUME TONNAGE
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Hypertrophy Overload Vault
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Micro-load tracking, RPE exertion metrics, and autonomous rest interval timing.
            </p>
          </div>

          {/* Volume Tonnage Metric Card */}
          <div className="bg-black/40 p-5 rounded-2xl border border-white/10 shrink-0 flex items-center space-x-6">
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Today's Volume Tonnage</div>
              <div className="text-4xl font-black text-indigo-400 font-mono">
                {currentVolume.toLocaleString()} <span className="text-xs text-indigo-300/80 font-normal">kg</span>
              </div>
            </div>
            <div className="h-10 w-[1px] bg-white/10" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Sets Finished</div>
              <div className="text-2xl font-bold text-white font-mono">{currentSets} Sets</div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Overload Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
            <span>VOLUME TONNAGE PROGRESS</span>
            <Trophy className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {volumeProgress}% <span className="text-xs text-slate-400 font-normal">of Session PR</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all"
              style={{ width: `${volumeProgress}%` }}
            />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
            <span>AVERAGE INTENSITY / RPE</span>
            <Flame className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            8.6 <span className="text-xs text-slate-400 font-normal">/ 10 RPE</span>
          </div>
          <div className="text-[11px] text-rose-400 font-medium">Optimal Mechanical Tension (1-2 RIR)</div>
        </div>

        {/* Live Rest Timer Widget */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold">
            <span>AUTONOMIC REST CLOCK</span>
            <span className="font-mono text-indigo-400">{isRestRunning ? 'Counting Down' : 'Rest Idling'}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="text-3xl font-black text-indigo-400 font-mono">
              {restTimeLeft} <span className="text-xs text-indigo-300/80 font-normal">sec</span>
            </div>
            <div className="flex space-x-1">
              <button
                onClick={() => startRestTimer(60)}
                className="rounded-lg bg-white/5 hover:bg-white/10 px-2 py-1 text-xs text-slate-300 border border-white/5 font-mono cursor-pointer"
              >
                60s
              </button>
              <button
                onClick={() => startRestTimer(90)}
                className="rounded-lg bg-white/5 hover:bg-white/10 px-2 py-1 text-xs text-slate-300 border border-white/5 font-mono cursor-pointer"
              >
                90s
              </button>
              <button
                onClick={() => startRestTimer(180)}
                className="rounded-lg bg-white/5 hover:bg-white/10 px-2 py-1 text-xs text-slate-300 border border-white/5 font-mono cursor-pointer"
              >
                180s
              </button>
              <button
                onClick={() => {
                  setIsRestRunning(false);
                  setRestTimeLeft(restSeconds);
                }}
                className="rounded-lg bg-white/5 hover:bg-white/10 p-1 text-slate-400 hover:text-white border border-white/5 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Set Logging Chamber */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Plus className="h-5 w-5 text-indigo-400" />
              <span>Record Working Set</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Logs weight, reps, and RPE into the progressive overload graph.
            </p>
          </div>

          {/* Quick Exercise Chips */}
          <div className="flex flex-wrap gap-1.5">
            {exercisePresets.slice(0, 3).map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setExerciseName(ex)}
                className="rounded-xl bg-white/5 hover:bg-indigo-500/20 px-3 py-1 text-xs text-slate-300 hover:text-indigo-300 border border-white/10 hover:border-indigo-500/40 transition-all font-mono cursor-pointer"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleLogSet} className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Exercise Movement</label>
            <input
              type="text"
              value={exerciseName}
              onChange={(e) => setExerciseName(e.target.value)}
              placeholder="e.g. Incline Dumbbell Press"
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Load (kg)</label>
            <input
              type="number"
              step="0.5"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-indigo-400 focus:border-indigo-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Reps</label>
            <input
              type="number"
              value={reps}
              onChange={(e) => setReps(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-white focus:border-indigo-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">RPE (1-10)</label>
            <div className="flex space-x-2">
              <input
                type="number"
                step="0.5"
                min="5"
                max="10"
                value={rpe}
                onChange={(e) => setRpe(Number(e.target.value))}
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-rose-400 focus:border-rose-400 focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-2.5 text-xs font-black uppercase text-white shadow-md hover:from-indigo-400 hover:to-purple-500 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {submitting ? 'Logging...' : 'Log Set'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Completed Sets Ledger */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white flex items-center space-x-2">
          <CheckCircle2 className="h-4 w-4 text-indigo-400" />
          <span>Active Session Working Sets</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-card p-4 rounded-2xl flex items-center justify-between border-l-4 border-indigo-500">
            <div>
              <span className="text-[10px] font-bold uppercase text-indigo-400 font-mono">Set 1 • Overload Met</span>
              <h4 className="text-sm font-bold text-white">Incline Dumbbell Press</h4>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                42 kg × 8 reps @ RPE 8.5 (Volume: 336 kg)
              </div>
            </div>
            <div className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
              +1.5 kg PR
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl flex items-center justify-between border-l-4 border-indigo-500">
            <div>
              <span className="text-[10px] font-bold uppercase text-indigo-400 font-mono">Set 2 • Overload Met</span>
              <h4 className="text-sm font-bold text-white">Incline Dumbbell Press</h4>
              <div className="text-xs text-slate-400 font-mono mt-0.5">
                42 kg × 8 reps @ RPE 9.0 (Volume: 336 kg)
              </div>
            </div>
            <div className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded border border-indigo-500/20">
              Target Hit
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
