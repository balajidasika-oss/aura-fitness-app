import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  LayoutGrid,
  Dumbbell,
  Flame,
  Apple,
  Sparkles,
  Trophy,
  Timer,
  Play,
  Pause,
  RotateCcw,
  ArrowUp,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { soundFx } from '../utils/audio';
import { useToast } from '../context/ToastContext';

export type ClientDockTab = 'hub' | 'workout' | 'cardio' | 'nutrition' | 'yoga' | 'profile';

interface FloatingWorkoutDockProps {
  activeTab: ClientDockTab;
  onSelectTab: (tab: ClientDockTab) => void;
}

const DOCK_ITEMS: { id: ClientDockTab; label: string; icon: React.ComponentType<{ className?: string }>; accent: string }[] = [
  { id: 'hub', label: 'Hub', icon: LayoutGrid, accent: 'text-emerald-400' },
  { id: 'workout', label: 'Strength', icon: Dumbbell, accent: 'text-indigo-400' },
  { id: 'cardio', label: 'Cardio', icon: Flame, accent: 'text-rose-400' },
  { id: 'nutrition', label: 'Meals', icon: Apple, accent: 'text-emerald-400' },
  { id: 'yoga', label: 'AI Studio', icon: Sparkles, accent: 'text-violet-400' },
  { id: 'profile', label: 'Profile', icon: Trophy, accent: 'text-amber-400' },
];

export const FloatingWorkoutDock: React.FC<FloatingWorkoutDockProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const { showToast } = useToast();
  const [timerOpen, setTimerOpen] = useState(false);
  const [presetSeconds, setPresetSeconds] = useState(90);
  const [secondsLeft, setSecondsLeft] = useState(90);
  const [isRunning, setIsRunning] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 320);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft <= 0) {
      setIsRunning(false);
      soundFx.playSuccessChime();
      showToast('Rest interval complete — ready for your next set!', 'success');
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, secondsLeft, showToast]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const progressPct = presetSeconds > 0 ? Math.round(((presetSeconds - secondsLeft) / presetSeconds) * 100) : 0;

  return createPortal(
    <>
      {/* Floating Rest Timer Pill + Back-to-Top (Right Edge) */}
      <div className="fixed bottom-20 sm:bottom-24 right-3 sm:right-6 z-40 flex flex-col items-end gap-2.5 pointer-events-none">
        {showScrollTop && (
          <button
            type="button"
            onClick={() => {
              soundFx.playTapSound();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Scroll to top"
            className="pointer-events-auto w-10 h-10 rounded-full glass-card-elevated border border-[var(--border-medium)] flex items-center justify-center text-[var(--text-primary)] shadow-xl hover:scale-110 active:scale-95 transition-all"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        {/* Expandable Rest Timer Card */}
        {timerOpen && (
          <div className="pointer-events-auto w-60 glass-card-elevated border border-[var(--border-medium)] rounded-2xl p-3.5 shadow-2xl animate-scale-in space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Rest Timer
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTimerOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--bg-surface-2)] text-[var(--text-muted)]"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-[var(--bg-surface-1)] border border-[var(--border-subtle)] rounded-xl px-3 py-2">
              <span className="text-2xl font-black font-mono text-[var(--text-primary)]">
                {formatTimer(secondsLeft)}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTapSound();
                    if (secondsLeft === 0) setSecondsLeft(presetSeconds);
                    setIsRunning((r) => !r);
                  }}
                  className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md hover:brightness-110 active:scale-95 transition"
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTapSound();
                    setIsRunning(false);
                    setSecondsLeft(presetSeconds);
                  }}
                  className="w-8 h-8 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center hover:text-[var(--text-primary)] active:scale-95 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full h-1 rounded-full bg-[var(--bg-surface-2)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    soundFx.playTapSound();
                    setPresetSeconds(sec);
                    setSecondsLeft(sec);
                    setIsRunning(true);
                  }}
                  className={`py-1.5 rounded-lg text-[10px] font-bold font-mono border transition ${
                    presetSeconds === sec
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                      : 'bg-[var(--bg-surface-1)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Compact Floating Rest Timer Trigger Pill */}
        {!timerOpen && (
          <button
            type="button"
            onClick={() => {
              soundFx.playTapSound();
              setTimerOpen(true);
            }}
            className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full glass-card-elevated border border-[var(--border-medium)] shadow-xl hover:scale-105 active:scale-95 transition-all"
          >
            <Timer className={`w-3.5 h-3.5 ${isRunning ? 'text-emerald-400 animate-pulse' : 'text-cyan-400'}`} />
            <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
              {isRunning ? formatTimer(secondsLeft) : 'Rest Timer'}
            </span>
            <ChevronUp className="w-3 h-3 text-[var(--text-muted)]" />
          </button>
        )}
      </div>

      {/* Bottom Floating Navigation Dock */}
      <nav
        aria-label="Quick module dock"
        className="floating-dock px-2 py-1.5 sm:px-3 sm:py-2 gap-1 sm:gap-1.5 max-w-[95vw] overflow-x-auto no-scrollbar"
      >
        {DOCK_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`group relative flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-bold transition-all duration-300 whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30 scale-[1.03]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
              }`}
            >
              <Icon className={`w-4 h-4 transition-transform group-hover:-translate-y-0.5 ${isActive ? 'text-white' : item.accent}`} />
              <span className={isActive ? 'inline' : 'hidden sm:inline'}>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>,
    document.body
  );
};
