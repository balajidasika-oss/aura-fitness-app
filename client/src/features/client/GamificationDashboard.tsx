import React from 'react';
import { Flame, Trophy, Zap, Activity, Award } from 'lucide-react';

interface GamificationDashboardProps {
  yogaCompleted?: boolean;
  zumbaCompleted?: boolean;
  streak?: number;
  totalLogsSubmitted?: number;
  totalRepsVolume?: number;
  bestPoseAccuracy?: number;
}

export const GamificationDashboard: React.FC<GamificationDashboardProps> = ({
  yogaCompleted = false,
  zumbaCompleted = false,
  streak = 0,
  totalLogsSubmitted = 0,
  totalRepsVolume = 0,
  bestPoseAccuracy = 0,
}) => {
  const ironWeekUnlocked = streak >= 7;
  const formMasterUnlocked = bestPoseAccuracy >= 85;
  const unlockedCount =
    (yogaCompleted ? 1 : 0) +
    (zumbaCompleted ? 1 : 0) +
    (ironWeekUnlocked ? 1 : 0) +
    (formMasterUnlocked ? 1 : 0);

  const level = Math.floor(totalLogsSubmitted / 3) + 1;
  const ranks = ['Novice', 'Rookie', 'Contender', 'Pro Contender', 'Elite', 'Apex Master'];
  const rankTitle = ranks[Math.min(level - 1, ranks.length - 1)];
  const formattedReps =
    totalRepsVolume >= 1000
      ? `${(totalRepsVolume / 1000).toFixed(1)}k reps`
      : `${totalRepsVolume} reps`;

  return (
    <div className="w-full glass-card-elevated border border-[var(--border-medium)] rounded-3xl p-6 md:p-8 mb-8 relative overflow-hidden">
      {/* Ambient Background Gradients */}
      <div className="animate-float-slow absolute -top-20 -right-20 w-64 h-64 bg-emerald-500/15 rounded-full blur-[80px] pointer-events-none" />
      <div className="animate-float-reverse absolute -bottom-20 -left-20 w-64 h-64 bg-pink-500/10 rounded-full blur-[80px] pointer-events-none" />

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] uppercase flex items-center gap-3">
            <Trophy className="w-6 h-6 text-amber-400" />
            Athlete Profile
          </h2>
          <p className="text-[var(--text-secondary)] font-semibold mt-1 text-sm">
            Level {level} · {rankTitle} · {totalLogsSubmitted} Logged {totalLogsSubmitted === 1 ? 'Session' : 'Sessions'}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 w-full md:w-auto">
          <div className="flex-1 md:flex-none surface-card rounded-2xl px-4 sm:px-5 py-3 flex flex-col items-center justify-center border border-[var(--border-subtle)]">
            <span className="text-[11px] text-[var(--text-muted)] font-semibold uppercase tracking-wider mb-1">
              Streak
            </span>
            <div className="flex items-center gap-2">
              <Flame className={`w-5 h-5 ${streak > 0 ? 'text-amber-500 fill-amber-500' : 'text-[var(--text-muted)]'}`} />
              <span className="text-lg sm:text-xl font-bold font-mono text-[var(--text-primary)]">{streak}d</span>
            </div>
          </div>
          <div className="flex-1 md:flex-none surface-card rounded-2xl px-4 sm:px-5 py-3 flex flex-col items-center justify-center border border-[var(--border-subtle)]">
            <span className="text-[11px] text-[var(--text-muted)] font-semibold uppercase tracking-wider mb-1">
              Strength Vol
            </span>
            <div className="flex items-center gap-2">
              <Zap className={`w-5 h-5 ${totalRepsVolume > 0 ? 'text-cyan-400 fill-cyan-400' : 'text-[var(--text-muted)]'}`} />
              <span className="text-lg sm:text-xl font-bold font-mono text-[var(--text-primary)]">{formattedReps}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 relative z-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest">
            Trophy Room
          </h3>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full">
            {unlockedCount} / 4 Unlocked
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {/* Yoga Badge */}
          <div
            className={`${
              yogaCompleted
                ? 'bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                : 'bg-[var(--bg-surface-1)] border-[var(--border-subtle)] opacity-60 grayscale'
            } border rounded-2xl p-4 flex flex-col items-center text-center relative overflow-hidden group hover:scale-[1.03] transition-all`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                yogaCompleted ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-400' : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'
              }`}
            >
              <Activity className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[var(--text-primary)]">First Flow</h4>
            <p className="text-xs font-medium mt-1 text-[var(--text-secondary)]">
              {yogaCompleted ? 'Yoga Completed' : 'Complete a Yoga session'}
            </p>
          </div>

          {/* Zumba Badge */}
          <div
            className={`${
              zumbaCompleted
                ? 'bg-gradient-to-br from-pink-500/20 to-rose-500/10 border-pink-500/40 shadow-lg shadow-pink-500/10'
                : 'bg-[var(--bg-surface-1)] border-[var(--border-subtle)] opacity-60 grayscale'
            } border rounded-2xl p-4 flex flex-col items-center text-center relative overflow-hidden group hover:scale-[1.03] transition-all`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                zumbaCompleted ? 'bg-pink-500/20 text-pink-500 dark:text-pink-400' : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'
              }`}
            >
              <Zap className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[var(--text-primary)]">Rhythm Star</h4>
            <p className="text-xs font-medium mt-1 text-[var(--text-secondary)]">
              {zumbaCompleted ? 'Zumba Booked' : 'Book a Zumba class'}
            </p>
          </div>

          {/* Iron Week Badge */}
          <div
            className={`${
              ironWeekUnlocked
                ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/10 border-amber-500/40 shadow-lg shadow-amber-500/10'
                : 'bg-[var(--bg-surface-1)] border-[var(--border-subtle)] opacity-60 grayscale'
            } border rounded-2xl p-4 flex flex-col items-center text-center relative overflow-hidden group hover:scale-[1.03] transition-all`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                ironWeekUnlocked ? 'bg-amber-500/20 text-amber-500 dark:text-amber-400' : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'
              }`}
            >
              <Flame className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[var(--text-primary)]">Iron Week</h4>
            <p className="text-xs font-medium mt-1 text-[var(--text-secondary)]">
              {ironWeekUnlocked ? `${streak} Day Streak!` : '7 Day Streak'}
            </p>
          </div>

          {/* Form Master Badge */}
          <div
            className={`${
              formMasterUnlocked
                ? 'bg-gradient-to-br from-violet-500/20 to-cyan-500/10 border-violet-500/40 shadow-lg shadow-violet-500/10'
                : 'bg-[var(--bg-surface-1)] border-[var(--border-subtle)] opacity-60 grayscale'
            } border rounded-2xl p-4 flex flex-col items-center text-center relative overflow-hidden group hover:scale-[1.03] transition-all`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                formMasterUnlocked ? 'bg-violet-500/20 text-violet-500 dark:text-violet-400' : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'
              }`}
            >
              <Award className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[var(--text-primary)]">Form Master</h4>
            <p className="text-xs font-medium mt-1 text-[var(--text-secondary)]">
              {formMasterUnlocked ? `${bestPoseAccuracy}% AI Alignment` : '85%+ AI Pose Score'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
