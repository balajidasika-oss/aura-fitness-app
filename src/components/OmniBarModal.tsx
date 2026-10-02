import React, { useState, useEffect, useRef } from 'react';
import {
  Terminal,
  X,
  CornerDownLeft,
  CheckCircle2,
  AlertCircle,
  Zap,
  Utensils,
  Wallet,
  Activity
} from 'lucide-react';
import { api } from '../services/api';
import { sounds } from '../utils/audio';
import { getErrorMessage } from '../utils/errors';

interface OmniBarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const OmniBarModal: React.FC<OmniBarModalProps> = ({
  isOpen,
  onClose,
  onRefresh,
  soundEnabled,
}) => {
  const [command, setCommand] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const timeout = window.setTimeout(() => {
        inputRef.current?.focus();
        setFeedback(null);
        setCommand('');
      }, 50);
      return () => window.clearTimeout(timeout);
    }
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim() || loading) return;

    setLoading(true);
    setFeedback(null);

    try {
      const res = await api.runOmniBarCommand(command.trim());
      if (res.success) {
        if (soundEnabled) sounds.playCoinChime();
        setFeedback({ success: true, message: res.message });
        setCommand('');
        onRefresh();
      } else {
        if (soundEnabled) sounds.playVoidLoss();
        setFeedback({ success: false, message: res.message || 'Syntax error.' });
      }
    } catch (err) {
      if (soundEnabled) sounds.playVoidLoss();
      setFeedback({
        success: false,
        message: `Command failed: ${getErrorMessage(err)}`,
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const quickTemplates = [
    { label: '+4500 Trading ROI', cmd: '+4500 Prostar Swing Trade ROI', icon: Wallet },
    { label: '-180 Supplements', cmd: '-180 High Purity Whey & Creatine', icon: Wallet },
    { label: 'stake 50 on Deep Work', cmd: 'stake 50 on Neural Model Fine-Tuning', icon: Zap },
    { label: 'meal 650cal 50p 60c 20f Ribeye Bowl', cmd: 'meal 650cal 50p 60c 20f Grilled Steak & Sweet Potato', icon: Utensils },
    { label: 'bio 74hrv 88sleep 48rhr', cmd: 'bio 74hrv 88sleep 48rhr', icon: Activity },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="w-full max-w-2xl rounded-3xl border border-cyan-500/30 bg-[#0c1222] p-6 shadow-2xl shadow-cyan-500/10 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center space-x-3">
            <div className="rounded-xl bg-cyan-500/20 p-2.5 text-cyan-400 border border-cyan-500/30">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-mono">Raycast Command Palette</h3>
              <p className="text-xs text-slate-400">Natural language telemetry ingestion engine</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="relative">
          <input
            ref={inputRef}
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Type any command: '+500 Client retainer', 'stake 50 on Deep Work', 'meal 600cal 45p'..."
            className="w-full rounded-2xl bg-black/50 border border-white/15 px-4 py-3.5 pr-24 font-mono text-sm text-cyan-300 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none transition-all shadow-inner"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-2.5 top-2.5 flex items-center space-x-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-3 py-1.5 font-mono text-xs font-bold text-black transition-all cursor-pointer disabled:opacity-50"
          >
            <span>Run</span>
            <CornerDownLeft className="h-3.5 w-3.5" />
          </button>
        </form>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`flex items-start space-x-2.5 rounded-2xl p-3.5 font-mono text-xs ${
              feedback.success
                ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-950/40 text-rose-300 border border-rose-500/30'
            }`}
          >
            {feedback.success ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            )}
            <div>{feedback.message}</div>
          </div>
        )}

        {/* Quick Suggestion Chips */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Rapid Telemetry Presets
          </div>
          <div className="flex flex-wrap gap-2">
            {quickTemplates.map((t, idx) => {
              const Icon = t.icon;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCommand(t.cmd)}
                  className="flex items-center space-x-1.5 rounded-xl bg-white/5 hover:bg-cyan-500/20 px-3 py-1.5 text-xs text-slate-300 hover:text-cyan-300 border border-white/10 hover:border-cyan-500/40 transition-all font-mono cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5 text-slate-400" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
