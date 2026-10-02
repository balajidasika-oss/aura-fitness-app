import React, { useState } from 'react';
import {
  Zap,
  Flame,
  Dumbbell,
  Utensils,
  Wallet,
  Activity,
  CheckCircle2,
  Circle,
  ArrowRight,
  TrendingUp,
  Sparkles,
  Play
} from 'lucide-react';
import type { DopamineWalletState, Task, DailyNutritionResponse } from '../types';
import { sounds } from '../utils/audio';

interface TodayCockpitProps {
  wallet: DopamineWalletState | null;
  tasks: Task[];
  nutrition: DailyNutritionResponse | null;
  onNavigateTab: (tab: 'today' | 'execution' | 'workout' | 'nutrition' | 'finance' | 'biomarkers' | 'zumba' | 'yoga') => void;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const TodayCockpit: React.FC<TodayCockpitProps> = ({
  wallet,
  tasks,
  nutrition,
  onNavigateTab,
  soundEnabled,
}) => {
  // Local daily quests with satisfying interactive state
  const [dailyQuests, setDailyQuests] = useState([
    {
      id: 'q1',
      title: 'Execute 90-Minute Zero-Distraction Deep Sprint',
      pillar: 'execution' as const,
      reward: 35,
      completed: false,
      tag: 'Focus',
      icon: Zap,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/20'
    },
    {
      id: 'q2',
      title: 'Push Protocol: Hit 14,000 kg Volume Tonnage',
      pillar: 'workout' as const,
      reward: 40,
      completed: false,
      tag: 'Strength',
      icon: Dumbbell,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/20'
    },
    {
      id: 'q3',
      title: 'Reach 180g Anabolic Target with Whole Foods',
      pillar: 'nutrition' as const,
      reward: 25,
      completed: true,
      tag: 'Fuel',
      icon: Utensils,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20'
    },
    {
      id: 'q4',
      title: 'Protect Runway: Zero Unplanned Impulse Spend',
      pillar: 'finance' as const,
      reward: 20,
      completed: false,
      tag: 'Runway',
      icon: Wallet,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20'
    },
  ]);

  const toggleQuest = (id: string) => {
    setDailyQuests((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          const nextState = !q.completed;
          if (nextState && soundEnabled) {
            sounds.playCoinChime();
          }
          return { ...q, completed: nextState };
        }
        return q;
      })
    );
  };

  const completedCount = dailyQuests.filter((q) => q.completed).length;
  const questProgress = Math.round((completedCount / dailyQuests.length) * 100);

  // Quick Action Dock Items
  const quickActions = [
    {
      title: 'Deep Flow Sprint',
      desc: 'Start 50m timer & lock stake',
      icon: Zap,
      tab: 'execution' as const,
      gradient: 'from-cyan-500 to-indigo-600',
      borderGlow: 'hover:border-cyan-500/50',
    },
    {
      title: 'Log Workout Sets',
      desc: 'Progressive overload ledger',
      icon: Dumbbell,
      tab: 'workout' as const,
      gradient: 'from-indigo-500 to-purple-600',
      borderGlow: 'hover:border-indigo-500/50',
    },
    {
      title: 'Fuel Scanner',
      desc: 'Log meal & macro breakdown',
      icon: Utensils,
      tab: 'nutrition' as const,
      gradient: 'from-emerald-500 to-teal-600',
      borderGlow: 'hover:border-emerald-500/50',
    },
    {
      title: 'Runway Radar',
      desc: 'Check survival & impulse lock',
      icon: Wallet,
      tab: 'finance' as const,
      gradient: 'from-amber-500 to-orange-600',
      borderGlow: 'hover:border-amber-500/50',
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto">
      {/* Hero: Bio-Battery & Focus Cockpit */}
      <div className="glass-card-glow-cyan rounded-3xl p-6 sm:p-10 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 rounded-full bg-cyan-500/10 px-3 py-1 border border-cyan-500/20">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold tracking-wide text-cyan-300 uppercase">
                System Status: High Performance Flow
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              Welcome back, Balaji
            </h1>
            <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
              Your autonomic recovery is at <span className="text-emerald-400 font-bold">88%</span>. 
              Dopamine reserve is primed for high-leverage execution.
            </p>
          </div>

          {/* Bio-Battery & Readiness Widget */}
          <div className="flex items-center space-x-4 bg-black/40 p-4 rounded-2xl border border-white/10 shrink-0">
            <div className="relative flex items-center justify-center">
              <div className="h-16 w-16 rounded-full border-4 border-cyan-500/30 flex items-center justify-center">
                <span className="font-mono text-xl font-black text-cyan-300">88%</span>
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-slate-200">Biological Battery</div>
              <div className="text-[11px] text-emerald-400 font-mono">HRV 72ms • 7h 45m Sleep</div>
              <div className="text-[10px] text-slate-400">Pace of aging: 0.78x</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Quests & Quick Telemetry Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Today's Core Quests */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <h2 className="text-base font-bold text-white tracking-tight">Today's Core Objectives</h2>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {completedCount} of {dailyQuests.length} Completed ({questProgress}%)
            </span>
          </div>

          <div className="space-y-3">
            {dailyQuests.map((quest) => {
              const Icon = quest.icon;
              return (
                <div
                  key={quest.id}
                  onClick={() => toggleQuest(quest.id)}
                  className={`glass-card p-4 rounded-2xl flex items-center justify-between gap-4 cursor-pointer transition-all ${
                    quest.completed
                      ? 'border-emerald-500/30 bg-emerald-950/20 opacity-80'
                      : 'hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <button className="shrink-0 text-slate-400 hover:text-emerald-400 transition-colors">
                      {quest.completed ? (
                        <CheckCircle2 className="h-6 w-6 text-emerald-400 fill-emerald-500/20" />
                      ) : (
                        <Circle className="h-6 w-6" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center space-x-2 mb-0.5">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${quest.bgColor} ${quest.color} border ${quest.borderColor}`}>
                          {quest.tag}
                        </span>
                      </div>
                      <div className={`text-sm font-semibold truncate ${quest.completed ? 'line-through text-slate-400' : 'text-slate-100'}`}>
                        {quest.title}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <div className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20">
                      +{quest.reward} DP
                    </div>
                    <Icon className={`h-4 w-4 ${quest.color}`} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Staked Task Highlight if any */}
          {tasks.length > 0 && (
            <div className="rounded-2xl border border-cyan-500/20 bg-cyan-950/20 p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Flame className="h-5 w-5 text-cyan-400 animate-pulse" />
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-cyan-300">Active High-Stakes Task</div>
                  <div className="text-xs font-bold text-white">{tasks[0]?.title}</div>
                </div>
              </div>
              <button
                onClick={() => onNavigateTab('execution')}
                className="text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
              >
                <span>Enter Zone</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right 5 Cols: Live Metric Gauges */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center space-x-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-bold text-white tracking-tight">Telemetry Matrix</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Dopamine Vault */}
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="text-xs text-slate-400 font-medium">Dopamine Vault</div>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {wallet?.balance ?? 165} <span className="text-xs text-amber-400/80 font-normal">DP</span>
              </div>
              <div className="text-[10px] text-slate-400">Guilt-Free Rewards Ready</div>
            </div>

            {/* Nutrition Protein */}
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="text-xs text-slate-400 font-medium">Anabolic Protein</div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {nutrition?.totals.proteinG ?? 0} <span className="text-xs text-emerald-400/80 font-normal">/ {nutrition?.targets.proteinG ?? 0}g</span>
              </div>
              <div className="text-[10px] text-slate-400">{nutrition?.percentages.protein ?? 0}% of Target Achieved</div>
            </div>

            {/* Focus Minutes */}
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="text-xs text-slate-400 font-medium">Deep Flow Time</div>
              <div className="text-2xl font-black text-cyan-400 font-mono">
                180 <span className="text-xs text-cyan-400/80 font-normal">mins</span>
              </div>
              <div className="text-[10px] text-slate-400">Zone Alpha Protocol</div>
            </div>

            {/* Financial Runway */}
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="text-xs text-slate-400 font-medium">Freedom Runway</div>
              <div className="text-2xl font-black text-amber-300 font-mono">
                14.5 <span className="text-xs text-amber-300/80 font-normal">mo</span>
              </div>
              <div className="text-[10px] text-slate-400">Zero-Income Buffer</div>
            </div>
          </div>

          {/* Biological Age Longevity Pill */}
          <div className="glass-card-interactive p-4 rounded-2xl flex items-center justify-between cursor-pointer" onClick={() => onNavigateTab('biomarkers')}>
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-rose-500 to-purple-600 flex items-center justify-center shadow-md">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">Longevity Index: Biological Delta</div>
                <div className="text-[11px] text-slate-400">Chronological 25.0 → Biological <span className="text-emerald-400 font-bold">20.4 (-4.6 yrs)</span></div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Action Dock (Quick Access to 4 Core Hubs) */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Play className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-bold text-white tracking-tight">Performance Hubs</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <div
                key={idx}
                onClick={() => onNavigateTab(action.tab)}
                className={`glass-card-interactive p-5 rounded-3xl space-y-3 cursor-pointer group border border-white/5 ${action.borderGlow}`}
              >
                <div className="flex items-center justify-between">
                  <div className={`h-10 w-10 rounded-2xl bg-gradient-to-tr ${action.gradient} flex items-center justify-center shadow-lg`}>
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {action.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
