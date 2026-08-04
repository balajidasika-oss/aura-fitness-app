import React, { useState } from 'react';
import {
  Shield,
  Coins,
  Clock,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { Task, DopamineWalletState, PillarType } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';

interface PillarExecutionProps {
  tasks: Task[];
  wallet: DopamineWalletState | null;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const PillarExecution: React.FC<PillarExecutionProps> = ({
  tasks,
  wallet,
  onRefresh,
  soundEnabled,
}) => {
  const [taskTitle, setTaskTitle] = useState('');
  const [stakeAmount, setStakeAmount] = useState<number>(20);
  const [pillar, setPillar] = useState<PillarType>('deep_work');
  const [submitting, setSubmitting] = useState(false);
  const [chaosModalResult, setChaosModalResult] = useState<any>(null);

  // Leisure reward catalogue
  const leisureCatalogue = [
    { id: 'netflix_45m', title: '45m High-Dopamine Media / Netflix', cost: 50, icon: '🍿' },
    { id: 'gaming_60m', title: '60m Pure Gaming Immersion', cost: 75, icon: '🎮' },
    { id: 'gourmet_cheat', title: 'Cheat Tier Culinary Indulgence', cost: 120, icon: '🍔' },
    { id: 'social_scroll_30m', title: '30m Guilt-Free Algorithmic Feed Access', cost: 40, icon: '📱' },
  ];

  const handleDeployTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    try {
      setSubmitting(true);
      await api.createTask({
        title: taskTitle.trim(),
        stakedTokens: stakeAmount,
        pillar,
      });

      if (soundEnabled) sounds.playStakeDeploy();
      setTaskTitle('');
      onRefresh();
    } catch (err) {
      console.error('Failed to deploy staked task:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      const res = await api.completeTask(taskId);
      if (res.success) {
        setChaosModalResult(res.result);
        if (soundEnabled) {
          if (res.result.tier === 'Jackpot 10x' || res.result.tier === 'Critical 3x') {
            sounds.playJackpotVictory();
          } else {
            sounds.playCoinChime();
          }
        }
        onRefresh();
      }
    } catch (err) {
      console.error('Failed to complete task:', err);
    }
  };

  const handleForfeitTask = async (taskId: string) => {
    if (!confirm('Execute Void Slash? All staked tokens will be permanently burned.')) return;
    try {
      const res = await api.forfeitTask(taskId);
      if (res.success) {
        if (soundEnabled) sounds.playVoidLoss();
        onRefresh();
      }
    } catch (err) {
      console.error('Failed to forfeit task:', err);
    }
  };

  const handleUnlockLeisure = async (leisureId: string) => {
    try {
      const res = await api.unlockLeisure(leisureId);
      if (res.success) {
        if (soundEnabled) sounds.playJackpotVictory();
        alert(`🎉 Leisure Unlocked! ${res.unlock.title} is now active.`);
        onRefresh();
      }
    } catch (err) {
      console.error('Failed to unlock leisure:', err);
    }
  };

  const stagedTasks = tasks.filter((t) => t.status === 'staged' || t.status === 'deployed');

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl glass-panel-glow-cyan p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="rounded-md bg-cyan-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-300 border border-cyan-500/40">
                PILLAR I
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase font-mono">
                Execution Engine & Chaos Dopamine Vault
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Lock tokens at stake before deep work sprints. Win variable stochastic multipliers or burn to the void.
            </p>
          </div>

          {/* Wallet Balances Card */}
          <div className="flex items-center space-x-4 rounded-xl bg-black/50 border border-white/10 p-4 shrink-0">
            <div className="flex flex-col text-right">
              <span className="font-mono text-[10px] text-slate-400 uppercase">Available Liquidity</span>
              <span className="font-mono text-2xl font-black text-amber-400">
                {wallet?.balance ?? 0} <span className="text-xs text-amber-300/80">DP</span>
              </span>
            </div>
            <div className="h-8 w-[1px] bg-white/10" />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] text-slate-400 uppercase">Burned to Void</span>
              <span className="font-mono text-sm font-bold text-rose-400">
                {wallet?.lifetimeBurned ?? 0} DP
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Task Deployment & Staking Form */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10">
        <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-cyan-400 mb-4 flex items-center space-x-2">
          <Zap className="h-4 w-4" />
          <span>Deploy Staked Action</span>
        </h3>

        <form onSubmit={handleDeployTask} className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label className="block font-mono text-xs text-slate-300 mb-1.5 uppercase font-semibold">
              Mission Objective
            </label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., Code Zero-Knowledge Proof Module in Rust (90m Sprint)"
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 transition-all"
              required
            />
          </div>

          <div className="md:col-span-3">
            <label className="block font-mono text-xs text-slate-300 mb-1.5 uppercase font-semibold">
              Target Pillar
            </label>
            <select
              value={pillar}
              onChange={(e: any) => setPillar(e.target.value)}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 transition-all"
            >
              <option value="deep_work">Deep Work / Code</option>
              <option value="fitness">Fitness / Iron Ledger</option>
              <option value="nutrition">Nutrition Protocol</option>
              <option value="finance">Capital Strategy</option>
              <option value="mindset">Mindset / Bio</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block font-mono text-xs text-slate-300 mb-1.5 uppercase font-semibold">
              Staked Dopamine (DP)
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                min="5"
                max={wallet?.balance || 500}
                value={stakeAmount}
                onChange={(e) => setStakeAmount(Number(e.target.value))}
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 font-mono text-sm text-amber-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400 transition-all"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2.5 font-mono text-xs font-black uppercase text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-indigo-500 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {submitting ? 'Locking...' : 'Lock Stake'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Active Missions Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white flex items-center space-x-2">
            <Shield className="h-4 w-4 text-cyan-400" />
            <span>Active Staked Missions ({stagedTasks.length})</span>
          </h3>
          <span className="font-mono text-xs text-slate-400">Execution or Void Sacrifice</span>
        </div>

        {stagedTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 p-8 text-center">
            <p className="font-mono text-sm text-slate-400">
              No active stakes deployed. Lock tokens above to enforce discipline.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stagedTasks.map((task) => (
              <div
                key={task._id}
                className="glass-panel rounded-2xl p-5 border border-white/10 hover:border-cyan-500/30 transition-all space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="rounded bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-400 uppercase border border-cyan-500/20">
                      {task.pillar.replace('_', ' ')}
                    </span>
                    <h4 className="font-mono text-base font-bold text-white leading-snug">
                      {task.title}
                    </h4>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 px-3 py-1 text-right border border-amber-500/20">
                    <div className="font-mono text-[10px] text-amber-300/80 uppercase font-semibold">Staked</div>
                    <div className="font-mono text-sm font-black text-amber-400">{task.stakedTokens} DP</div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-mono">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Live Stochastic ROI: 1.2x - 10.0x</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleForfeitTask(task._id)}
                      className="rounded-lg bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 font-mono text-xs font-semibold text-rose-400 border border-rose-500/20 transition-all cursor-pointer"
                    >
                      Forfeit & Burn
                    </button>
                    <button
                      onClick={() => handleCompleteTask(task._id)}
                      className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 px-4 py-1.5 font-mono text-xs font-black uppercase text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                    >
                      Execute Claim
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Leisure Market Unlock Vault */}
      <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2">
            <Coins className="h-5 w-5 text-amber-400" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
              Guilt-Free Dopamine Leisure Market
            </h3>
          </div>
          <span className="font-mono text-xs text-amber-300">
            Earned dopamine unlocks dopamine-rich privileges
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {leisureCatalogue.map((item) => {
            const canAfford = (wallet?.balance ?? 0) >= item.cost;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-white/5 bg-black/40 p-4 space-y-3 flex flex-col justify-between hover:border-amber-500/30 transition-all"
              >
                <div>
                  <div className="text-2xl mb-2">{item.icon}</div>
                  <h4 className="font-mono text-xs font-bold text-white">{item.title}</h4>
                </div>

                <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                  <span className="font-mono text-xs font-black text-amber-400">{item.cost} DP</span>
                  <button
                    onClick={() => handleUnlockLeisure(item.id)}
                    disabled={!canAfford}
                    className={`rounded-lg px-3 py-1 font-mono text-[11px] font-bold uppercase transition-all ${
                      canAfford
                        ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 cursor-pointer'
                        : 'bg-white/5 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Unlock
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chaos Reward Jackpot Modal */}
      {chaosModalResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-cyan-500/40 bg-[#0c1222] p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-cyan-400">
              <Sparkles className="h-5 w-5 animate-spin" />
              <h3 className="font-mono text-base font-black uppercase">
                Stochastic Chaos Reward Triggered!
              </h3>
            </div>

            <div className="rounded-xl bg-black/60 p-4 border border-white/10 space-y-2 text-center">
              <div className="font-mono text-xs text-slate-400 uppercase">Tier Unlocked</div>
              <div className="font-mono text-2xl font-black text-amber-400">
                {chaosModalResult.tier} ({chaosModalResult.multiplier}x Multiplier)
              </div>
              <div className="font-mono text-sm text-cyan-300">
                +{chaosModalResult.payout} DP Credited to Dopamine Vault
              </div>
            </div>

            <button
              onClick={() => setChaosModalResult(null)}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 py-3 font-mono text-xs font-black uppercase text-white shadow-lg hover:from-cyan-400 hover:to-indigo-500 transition-all cursor-pointer"
            >
              Acknowledge Reward
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
