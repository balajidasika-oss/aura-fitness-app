import React, { useState, useEffect } from 'react';
import {
  Zap,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Shield,
  Clock,
  Coins,
  Flame
} from 'lucide-react';
import type { Task, DopamineWalletState, PillarType } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';
import { getErrorMessage } from '../utils/errors';

interface PillarExecutionProps {
  tasks: Task[];
  wallet: DopamineWalletState | null;
  onRefresh: () => void;
  soundEnabled: boolean;
}

interface RewardRoll {
  tier: string;
  multiplier: number;
  payout: number;
  txId: string;
}

export const PillarExecution: React.FC<PillarExecutionProps> = ({
  tasks,
  wallet,
  onRefresh,
  soundEnabled,
}) => {
  // Staked Task creation state
  const [taskTitle, setTaskTitle] = useState('');
  const [stakeAmount, setStakeAmount] = useState<number>(25);
  const [pillar, setPillar] = useState<PillarType>('deep_work');
  const [submitting, setSubmitting] = useState(false);
  const [chaosModalResult, setChaosModalResult] = useState<RewardRoll | null>(null);

  // Live Flow / Pomodoro Clock state
  const [timerDuration, setTimerDuration] = useState<number>(50 * 60); // 50 min default
  const [timeLeft, setTimeLeft] = useState<number>(50 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [selectedSprintType, setSelectedSprintType] = useState<25 | 50 | 90>(50);

  useEffect(() => {
    if (!isTimerRunning) return undefined;
    if (timeLeft === 0) {
      const timeout = window.setTimeout(() => {
        setIsTimerRunning(false);
        if (soundEnabled) sounds.playFocusComplete();
        alert('🏆 Flow Sprint Complete! Claim your staked reward.');
      }, 0);
      return () => window.clearTimeout(timeout);
    }
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning, timeLeft, soundEnabled]);

  const setSprintDuration = (mins: 25 | 50 | 90) => {
    setSelectedSprintType(mins);
    setTimerDuration(mins * 60);
    setTimeLeft(mins * 60);
    setIsTimerRunning(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const timerProgress = ((timerDuration - timeLeft) / timerDuration) * 100;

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
      alert(`Failed to deploy task: ${getErrorMessage(err)}`);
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
      } else {
        alert('The task could not be completed. Please try again.');
      }
    } catch (err) {
      console.error('Failed to complete task:', err);
      alert(`Failed to complete task: ${getErrorMessage(err)}`);
    }
  };

  const handleForfeitTask = async (taskId: string) => {
    if (!confirm('Execute Void Slash? All staked tokens will be permanently burned.')) return;
    try {
      const res = await api.forfeitTask(taskId);
      if (res.success) {
        if (soundEnabled) sounds.playVoidLoss();
        onRefresh();
      } else {
        alert('The task could not be forfeited. Please try again.');
      }
    } catch (err) {
      console.error('Failed to forfeit task:', err);
      alert(`Failed to forfeit task: ${getErrorMessage(err)}`);
    }
  };

  const leisureCatalogue = [
    { id: 'netflix_45m', title: '45m High-Dopamine Cinema / Stream', cost: 50, icon: '🍿' },
    { id: 'gaming_60m', title: '60m Immersive Gaming Session', cost: 75, icon: '🎮' },
    { id: 'gourmet_cheat', title: 'Chef-Tier Culinary Reward', cost: 120, icon: '🍔' },
    { id: 'social_scroll_30m', title: '30m Guilt-Free Algorithmic Feed', cost: 40, icon: '📱' },
  ];

  const handleUnlockLeisure = async (leisureId: string) => {
    try {
      const res = await api.unlockLeisure(leisureId);
      if (res.success) {
        if (soundEnabled) sounds.playJackpotVictory();
        alert(`🎉 Leisure Unlocked! ${res.unlock.title} is now active.`);
        onRefresh();
      } else {
        alert('The leisure reward could not be unlocked. Please try again.');
      }
    } catch (err) {
      console.error('Failed to unlock leisure:', err);
      alert(`Failed to unlock leisure: ${getErrorMessage(err)}`);
    }
  };

  const stagedTasks = tasks.filter((t) => t.status === 'staged' || t.status === 'deployed');

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto">
      {/* Hero: Flow Room Interactive Live Timer */}
      <div className="glass-card-glow-cyan rounded-3xl p-6 sm:p-10 relative overflow-hidden text-center">
        <div className="max-w-xl mx-auto space-y-6 relative z-10">
          <div className="inline-flex items-center space-x-2 rounded-full bg-cyan-500/10 px-3 py-1 border border-cyan-500/20">
            <Flame className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-xs font-semibold tracking-wide text-cyan-300 uppercase">
              Live Deep Flow Chamber
            </span>
          </div>

          {/* Interactive Breathing Ring & Timer */}
          <div className="relative flex items-center justify-center my-4">
            <div className={`h-56 w-56 sm:h-64 sm:w-64 rounded-full border-2 border-cyan-500/20 flex flex-col items-center justify-center relative ${isTimerRunning ? 'animate-pulse-ring' : ''}`}>
              {/* Progress Arc Indicator */}
              <div 
                className="absolute inset-0 rounded-full border-4 border-cyan-400/80 transition-all duration-1000"
                style={{
                  clipPath: `polygon(50% 50%, 50% 0%, ${timerProgress >= 25 ? '100% 0%,' : ''} ${timerProgress >= 50 ? '100% 100%,' : ''} ${timerProgress >= 75 ? '0% 100%,' : ''} ${timerProgress > 0 ? '0% 0%,' : ''} 50% 0%)`
                }}
              />

              <div className="text-4xl sm:text-5xl font-black font-mono tracking-tighter text-white">
                {formatTime(timeLeft)}
              </div>
              <div className="text-xs font-medium text-cyan-300 mt-1 uppercase tracking-wider">
                {isTimerRunning ? 'Focus In Progress' : 'Ready to Sprint'}
              </div>
            </div>
          </div>

          {/* Sprint Presets */}
          <div className="flex items-center justify-center space-x-2">
            {[25, 50, 90].map((mins) => (
              <button
                key={mins}
                onClick={() => setSprintDuration(mins as 25 | 50 | 90)}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  selectedSprintType === mins
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'bg-white/5 text-slate-400 hover:text-white border border-white/5'
                }`}
              >
                {mins}m Sprint
              </button>
            ))}
          </div>

          {/* Timer Action Buttons */}
          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              className="flex items-center space-x-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 px-6 py-3 text-sm font-black uppercase text-white shadow-lg shadow-cyan-500/25 transition-all cursor-pointer"
            >
              {isTimerRunning ? (
                <>
                  <Pause className="h-4 w-4 fill-white" />
                  <span>Pause Sprint</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-white ml-0.5" />
                  <span>Start Flow Sprint</span>
                </>
              )}
            </button>

            <button
              onClick={() => {
                setIsTimerRunning(false);
                setTimeLeft(timerDuration);
              }}
              className="rounded-xl bg-white/5 hover:bg-white/10 p-3 text-slate-400 hover:text-white border border-white/10 transition-all cursor-pointer"
              title="Reset Sprint Timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Deploy Staked Objective */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Shield className="h-5 w-5 text-cyan-400" />
              <span>Deploy Staked Commitment</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Put dopamine tokens on the line to enforce ruthless focus. Complete to earn variable multipliers.
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Available Liquidity</div>
            <div className="text-base font-black text-amber-400 font-mono">{wallet?.balance ?? 0} DP</div>
          </div>
        </div>

        <form onSubmit={handleDeployTask} className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Mission Objective
            </label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Build Zero-Knowledge Authentication Layer in Rust"
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none transition-all"
              required
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Pillar Focus
            </label>
            <select
              value={pillar}
              onChange={(e) => {
                const selectedPillar = e.target.value;
                if (['deep_work', 'fitness', 'nutrition', 'finance', 'mindset'].includes(selectedPillar)) {
                  setPillar(selectedPillar as PillarType);
                }
              }}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none transition-all"
            >
              <option value="deep_work">Deep Work / Code</option>
              <option value="fitness">Fitness & Iron</option>
              <option value="nutrition">Nutrition Fuel</option>
              <option value="finance">Capital Strategy</option>
              <option value="mindset">Mindset & Recovery</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Stake Amount (DP)
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                min="5"
                max={wallet?.balance || 500}
                value={stakeAmount}
                onChange={(e) => setStakeAmount(Number(e.target.value))}
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-amber-400 focus:border-amber-400 focus:outline-none transition-all"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2.5 text-xs font-black uppercase text-white shadow-md hover:from-cyan-400 hover:to-indigo-500 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {submitting ? 'Locking...' : 'Lock Stake'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Active Staked Missions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Zap className="h-4 w-4 text-cyan-400" />
            <span>Active Staked Missions ({stagedTasks.length})</span>
          </h3>
          <span className="text-xs text-slate-400">Execution or Burn</span>
        </div>

        {stagedTasks.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">
            No active stakes deployed. Lock tokens above to enter high-accountability focus.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stagedTasks.map((task) => (
              <div
                key={task._id}
                className="glass-card p-5 rounded-2xl flex flex-col justify-between space-y-4 hover:border-cyan-500/30"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="rounded-md bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-400 uppercase border border-cyan-500/20">
                      {task.pillar.replace('_', ' ')}
                    </span>
                    <h4 className="text-base font-bold text-white">{task.title}</h4>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 px-3 py-1 text-right border border-amber-500/20 shrink-0">
                    <div className="text-[10px] text-amber-300 uppercase font-semibold">Staked</div>
                    <div className="text-sm font-black text-amber-400 font-mono">{task.stakedTokens} DP</div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <div className="flex items-center space-x-1 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Variable ROI: 1.2x - 10.0x</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleForfeitTask(task._id)}
                      className="rounded-xl bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-400 border border-rose-500/20 transition-all cursor-pointer"
                    >
                      Forfeit
                    </button>
                    <button
                      onClick={() => handleCompleteTask(task._id)}
                      className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 px-4 py-1.5 text-xs font-black uppercase text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                    >
                      Complete & Roll
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Guilt-Free Leisure Market */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2">
            <Coins className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold text-white">Guilt-Free Dopamine Rewards</h3>
              <p className="text-xs text-slate-400">Spend hard-earned tokens on intentional leisure.</p>
            </div>
          </div>
          <span className="text-xs text-amber-300 font-mono">Earned output unlocks pleasure</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {leisureCatalogue.map((item) => {
            const canAfford = (wallet?.balance ?? 0) >= item.cost;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-white/5 bg-black/40 p-4 space-y-3 flex flex-col justify-between hover:border-amber-500/30 transition-all"
              >
                <div>
                  <div className="text-3xl mb-2">{item.icon}</div>
                  <h4 className="text-xs font-bold text-white">{item.title}</h4>
                </div>

                <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                  <span className="font-mono text-xs font-black text-amber-400">{item.cost} DP</span>
                  <button
                    onClick={() => handleUnlockLeisure(item.id)}
                    disabled={!canAfford}
                    className={`rounded-xl px-3 py-1 text-[11px] font-bold uppercase transition-all ${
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

      {/* Stochastic Chaos Reward Modal */}
      {chaosModalResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-cyan-500/40 bg-[#0c1222] p-6 sm:p-8 shadow-2xl space-y-6 text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto h-16 w-16 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
              <Sparkles className="h-8 w-8 animate-spin" />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-cyan-400 uppercase tracking-widest">
                Stochastic Multiplier Unlocked!
              </div>
              <div className="text-3xl font-black text-white">
                {chaosModalResult.tier}
              </div>
              <div className="text-2xl font-mono font-bold text-amber-400">
                +{chaosModalResult.payout} DP Credited
              </div>
            </div>

            <button
              onClick={() => setChaosModalResult(null)}
              className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 py-3 text-xs font-black uppercase text-white shadow-lg transition-all cursor-pointer"
            >
              Collect Rewards & Return
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
