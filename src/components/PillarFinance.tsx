import React, { useState } from 'react';
import {
  DollarSign,
  ShieldCheck,
  Terminal,
  Target,
  Plus,
} from 'lucide-react';
import type { FinanceOverview } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';

interface PillarFinanceProps {
  finance: FinanceOverview | null;
  onRefresh: () => void;
  soundEnabled: boolean;
  onOpenOmniBar: () => void;
}

export const PillarFinance: React.FC<PillarFinanceProps> = ({
  finance,
  onRefresh,
  soundEnabled,
  onOpenOmniBar,
}) => {
  const [goalTitle, setGoalTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState<number>(5000);
  const [currentAmount, setCurrentAmount] = useState<number>(1000);
  const [category] = useState<any>('hardware');
  const [roiJustification, setRoiJustification] = useState('');

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;

    try {
      await api.createStrategicGoal({
        title: goalTitle.trim(),
        targetAmount,
        currentAmount,
        category,
        roiJustification: roiJustification.trim(),
        status: 'active',
      });

      if (soundEnabled) sounds.playCoinChime();
      alert(`🎯 Strategic Goal "${goalTitle}" locked!`);
      setGoalTitle('');
      setRoiJustification('');
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const netLiquidity = finance?.netLiquidity ?? 14250;
  const runwayMonths = finance?.runwayMonths ?? 4.0;
  const monthlyBurn = finance?.monthlyBurnRate ?? 3600;
  const strategicGoals = finance?.strategicGoals ?? [];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl glass-panel-glow-cyan p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="rounded-md bg-amber-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300 border border-amber-500/40">
                PILLAR IV
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase font-mono">
                Capital Radar & Sovereign Freedom Runway
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Real-time liquidity telemetry, burn-rate runway multiplier, and strategic hardware investment portfolios.
            </p>
          </div>

          <div className="flex items-center space-x-4 rounded-xl bg-black/50 border border-white/10 p-4 shrink-0">
            <div className="flex flex-col text-right font-mono">
              <span className="text-[10px] text-slate-400 uppercase">Sovereignty Runway</span>
              <span className="text-2xl font-black text-emerald-400">{runwayMonths.toFixed(1)} Months</span>
            </div>
            <div className="h-8 w-[1px] bg-white/10" />
            <div className="flex flex-col font-mono">
              <span className="text-[10px] text-slate-400 uppercase">Net Liquidity</span>
              <span className="text-xl font-black text-cyan-400">${netLiquidity.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Runway Radar & Burn Analytics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-1 font-mono">
          <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase">
            <ShieldCheck className="h-4 w-4" />
            <span>Liquid Warchest</span>
          </div>
          <div className="text-2xl font-black text-white">${netLiquidity.toLocaleString()}</div>
          <p className="text-[10px] text-slate-400">Available capital across cold & hot nodes</p>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-1 font-mono">
          <div className="flex items-center space-x-2 text-rose-400 text-xs font-bold uppercase">
            <DollarSign className="h-4 w-4" />
            <span>Monthly Burn Velocity</span>
          </div>
          <div className="text-2xl font-black text-rose-300">${monthlyBurn.toLocaleString()} / mo</div>
          <p className="text-[10px] text-slate-400">Fixed overhead and performance fuel costs</p>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-1 font-mono">
          <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase">
            <Terminal className="h-4 w-4" />
            <span>Omni-Bar CLI Staking</span>
          </div>
          <button
            onClick={onOpenOmniBar}
            className="mt-1 w-full rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 py-2 text-xs font-bold text-amber-300 uppercase cursor-pointer"
          >
            Launch Omni-Bar CLI
          </button>
        </div>
      </div>

      {/* Strategic Capital Goals */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2">
            <Target className="h-5 w-5 text-cyan-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
              Strategic Capital Investment Goals
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">High ROI Physical & Compute Hardware</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {strategicGoals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
            return (
              <div key={g._id} className="rounded-xl border border-white/5 bg-black/40 p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="rounded bg-cyan-500/10 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan-400 uppercase border border-cyan-500/20">
                      {g.category}
                    </span>
                    <h4 className="font-mono text-sm font-bold text-white mt-1">{g.title}</h4>
                  </div>
                  <span className="font-mono text-xs font-black text-cyan-400">{pct}%</span>
                </div>

                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex justify-between items-center text-xs font-mono text-slate-300">
                  <span>${g.currentAmount.toLocaleString()} saved</span>
                  <span className="text-slate-400">Target: ${g.targetAmount.toLocaleString()}</span>
                </div>

                {g.roiJustification && (
                  <p className="font-mono text-[11px] text-slate-400 italic">
                    ROI: {g.roiJustification}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Lock New Strategic Goal Form */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
        <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white flex items-center space-x-2">
          <Plus className="h-4 w-4 text-cyan-400" />
          <span>Deploy New Capital Investment Goal</span>
        </h3>

        <form onSubmit={handleCreateGoal} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block font-mono text-xs text-slate-300 mb-1">Asset Goal Title</label>
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g. Mac Studio M3 Ultra"
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-300 mb-1">Target Amount ($)</label>
            <input
              type="number"
              value={targetAmount}
              onChange={(e) => setTargetAmount(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2 font-mono text-xs text-emerald-400 focus:border-emerald-400 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-300 mb-1">Initial Capital Seed ($)</label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(Number(e.target.value))}
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2 font-mono text-xs text-cyan-400 focus:border-cyan-400 focus:outline-none"
                required
              />
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2 font-mono text-xs font-bold uppercase text-white shadow-lg cursor-pointer shrink-0"
              >
                Deploy
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
