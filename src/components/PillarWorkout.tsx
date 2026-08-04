import React, { useState } from 'react';
import {
  Dumbbell,
  Plus,
  Zap,
} from 'lucide-react';
import type { Workout, ExerciseLog } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';

interface PillarWorkoutProps {
  workouts: Workout[];
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const PillarWorkout: React.FC<PillarWorkoutProps> = ({
  workouts,
  onRefresh,
  soundEnabled,
}) => {
  const [split, setSplit] = useState<'Push' | 'Pull' | 'Legs' | 'Upper' | 'Lower'>('Push');
  const [exercises, setExercises] = useState<ExerciseLog[]>([
    {
      name: 'Incline Dumbbell Bench Press',
      targetMuscle: 'Chest / Anterior Deltoid',
      sets: [
        { setNumber: 1, weightKg: 36, reps: 10, rpe: 8, completed: true },
        { setNumber: 2, weightKg: 40, reps: 8, rpe: 9, completed: true },
        { setNumber: 3, weightKg: 40, reps: 7, rpe: 9.5, completed: true },
      ],
    },
    {
      name: 'Standing Barbell Overhead Press',
      targetMuscle: 'Deltoids / Triceps',
      sets: [
        { setNumber: 1, weightKg: 60, reps: 8, rpe: 8.5, completed: true },
        { setNumber: 2, weightKg: 65, reps: 6, rpe: 9, completed: true },
      ],
    }
  ]);
  const [logging, setLogging] = useState(false);

  const calculateTonnage = (exList: ExerciseLog[]) => {
    return exList.reduce((acc, ex) => {
      const exTonnage = ex.sets.reduce((sAcc, s) => sAcc + (s.weightKg * s.reps), 0);
      return acc + exTonnage;
    }, 0);
  };

  const handleAddSet = (exerciseIndex: number) => {
    const updated = [...exercises];
    const targetEx = updated[exerciseIndex];
    const lastSet = targetEx.sets[targetEx.sets.length - 1];
    targetEx.sets.push({
      setNumber: targetEx.sets.length + 1,
      weightKg: lastSet ? lastSet.weightKg : 20,
      reps: lastSet ? lastSet.reps : 10,
      rpe: lastSet ? lastSet.rpe : 8,
      completed: true,
    });
    setExercises(updated);
  };

  const handleSetChange = (exIdx: number, setIdx: number, field: string, val: number) => {
    const updated = [...exercises];
    updated[exIdx].sets[setIdx] = {
      ...updated[exIdx].sets[setIdx],
      [field]: val,
    };
    setExercises(updated);
  };

  const handleAddExercise = () => {
    setExercises([
      ...exercises,
      {
        name: 'Barbell Romanian Deadlift',
        targetMuscle: 'Hamstrings / Glutes',
        sets: [{ setNumber: 1, weightKg: 100, reps: 8, rpe: 8, completed: true }],
      },
    ]);
  };

  const handleCommitSession = async () => {
    try {
      setLogging(true);
      await api.logWorkout({
        name: `${split} Protocol Hypertrophy Blast`,
        split,
        exercises,
        durationMinutes: 55,
        totalVolumeKg: calculateTonnage(exercises),
        perceivedStrain: 8.5,
        testosteroneBoostFactor: 1.18,
        completedAt: new Date().toISOString(),
      });

      if (soundEnabled) sounds.playJackpotVictory();
      alert('💥 Iron Protocol Committed! Volume tonnage logged to neural telemetry.');
      onRefresh();
    } catch (err) {
      console.error('Failed to log workout session:', err);
    } finally {
      setLogging(false);
    }
  };

  const liveSessionTonnage = calculateTonnage(exercises);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl glass-panel-glow-cyan p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="rounded-md bg-indigo-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-300 border border-indigo-500/40">
                PILLAR II
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase font-mono">
                Iron Ledger & Progressive Hypertrophy
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Track multi-set progressive overload, cumulative volume tonnage, and mechanical tension telemetry.
            </p>
          </div>

          {/* Cumulative Volume Card */}
          <div className="flex items-center space-x-4 rounded-xl bg-black/50 border border-white/10 p-4 shrink-0">
            <div className="flex flex-col text-right">
              <span className="font-mono text-[10px] text-slate-400 uppercase">Live Session Tonnage</span>
              <span className="font-mono text-2xl font-black text-cyan-400">
                {liveSessionTonnage.toLocaleString()} <span className="text-xs text-cyan-300/80">kg</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Split Selector & Live Logging Matrix */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2">
            <Dumbbell className="h-5 w-5 text-cyan-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
              Hypertrophy Protocol Execution
            </h3>
          </div>

          <div className="flex space-x-1.5 rounded-xl bg-black/40 p-1 border border-white/5">
            {(['Push', 'Pull', 'Legs', 'Upper', 'Lower'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSplit(s)}
                className={`rounded-lg px-3 py-1 font-mono text-xs font-bold transition-all cursor-pointer ${
                  split === s
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Exercises List */}
        <div className="space-y-6">
          {exercises.map((ex, exIdx) => (
            <div key={exIdx} className="rounded-xl border border-white/5 bg-black/30 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  value={ex.name}
                  onChange={(e) => {
                    const updated = [...exercises];
                    updated[exIdx].name = e.target.value;
                    setExercises(updated);
                  }}
                  className="font-mono text-base font-bold text-white bg-transparent border-b border-white/10 focus:border-cyan-400 focus:outline-none px-1 py-0.5"
                />
                <button
                  onClick={() => handleAddSet(exIdx)}
                  className="flex items-center space-x-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-300 border border-cyan-500/30 transition-all cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Set</span>
                </button>
              </div>

              {/* Sets Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 uppercase">
                      <th className="pb-2">Set</th>
                      <th className="pb-2">Weight (kg)</th>
                      <th className="pb-2">Reps</th>
                      <th className="pb-2">RPE (1-10)</th>
                      <th className="pb-2 text-right">Volume</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {ex.sets.map((s, sIdx) => (
                      <tr key={sIdx} className="hover:bg-white/5">
                        <td className="py-2.5 text-cyan-400 font-bold">#{s.setNumber}</td>
                        <td className="py-2.5">
                          <input
                            type="number"
                            value={s.weightKg}
                            onChange={(e) => handleSetChange(exIdx, sIdx, 'weightKg', Number(e.target.value))}
                            className="w-20 rounded bg-black/40 border border-white/10 px-2 py-1 text-white font-mono text-xs"
                          />
                        </td>
                        <td className="py-2.5">
                          <input
                            type="number"
                            value={s.reps}
                            onChange={(e) => handleSetChange(exIdx, sIdx, 'reps', Number(e.target.value))}
                            className="w-16 rounded bg-black/40 border border-white/10 px-2 py-1 text-white font-mono text-xs"
                          />
                        </td>
                        <td className="py-2.5">
                          <input
                            type="number"
                            step="0.5"
                            value={s.rpe}
                            onChange={(e) => handleSetChange(exIdx, sIdx, 'rpe', Number(e.target.value))}
                            className="w-16 rounded bg-black/40 border border-white/10 px-2 py-1 text-amber-400 font-mono text-xs"
                          />
                        </td>
                        <td className="py-2.5 text-right font-bold text-slate-300">
                          {(s.weightKg * s.reps).toLocaleString()} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <button
            onClick={handleAddExercise}
            className="flex items-center space-x-2 rounded-xl bg-white/5 hover:bg-white/10 px-4 py-2.5 font-mono text-xs font-bold text-white border border-white/10 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Exercise Movement</span>
          </button>

          <button
            onClick={handleCommitSession}
            disabled={logging}
            className="flex items-center space-x-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 px-6 py-2.5 font-mono text-xs font-black uppercase text-white shadow-lg shadow-cyan-500/25 transition-all cursor-pointer disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            <span>{logging ? 'Committing...' : 'Commit Iron Session'}</span>
          </button>
        </div>
      </div>

      {/* Historical Sessions Log */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
        <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
          Historical Session Telemetry ({workouts.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workouts.map((w, idx) => (
            <div key={idx} className="rounded-xl border border-white/5 bg-black/30 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-cyan-300 uppercase">{w.split} Protocol</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {new Date(w.completedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center justify-between font-mono text-xs text-slate-300">
                <span>Total Tonnage:</span>
                <span className="font-black text-amber-400">{w.totalVolumeKg.toLocaleString()} kg</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
