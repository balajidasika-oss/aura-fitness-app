import React from 'react';
import {
  Flame,
  Terminal,
  Activity,
  Dumbbell,
  UtensilsCrossed,
  DollarSign,
  HeartPulse,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DopamineWalletState, BiomarkerTelemetry } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  wallet: DopamineWalletState | null;
  biomarkers: BiomarkerTelemetry | null;
  onOpenOmniBar: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  wallet,
  biomarkers,
  onOpenOmniBar,
  soundEnabled,
  setSoundEnabled,
}) => {
  const tabs = [
    { id: 'execution', label: 'I: Execution & Chaos', icon: Activity },
    { id: 'workout', label: 'II: Iron Ledger', icon: Dumbbell },
    { id: 'nutrition', label: 'III: Fuel Ledger', icon: UtensilsCrossed },
    { id: 'finance', label: 'IV: Capital Radar', icon: DollarSign },
    { id: 'biomarkers', label: 'V: Biomarker Core', icon: HeartPulse },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#060913]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand & System Status */}
        <div className="flex items-center space-x-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-purple-500 p-0.5 shadow-lg shadow-cyan-500/20">
            <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#0c1222]">
              <Flame className="h-5 w-5 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-base font-black tracking-wider text-white">
                LIFESYNC <span className="text-cyan-400">OS</span>
              </span>
              <span className="rounded-full bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-400 border border-cyan-500/20">
                v1.0
              </span>
            </div>
            <p className="font-mono text-[10px] text-slate-400 tracking-tight">
              Distributed Performance Engine
            </p>
          </div>
        </div>

        {/* 5-Pillar Navigation Tabs */}
        <nav className="hidden lg:flex items-center space-x-1 rounded-xl bg-black/40 p-1 border border-white/5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Telemetry & Quick Action HUD */}
        <div className="flex items-center space-x-3">
          {/* Dopamine Balance Indicator */}
          <div className="flex items-center space-x-2 rounded-lg bg-amber-500/10 px-3 py-1.5 border border-amber-500/30">
            <span className="text-xs">⚡</span>
            <div className="flex flex-col">
              <span className="font-mono text-[9px] uppercase tracking-wider text-amber-300/80 font-bold">
                Dopamine
              </span>
              <span className="font-mono text-xs font-black text-amber-400">
                {wallet ? wallet.balance : 0} <span className="text-[9px] text-amber-300/60">DP</span>
              </span>
            </div>
          </div>

          {/* BPI Indicator */}
          <div className="hidden sm:flex items-center space-x-2 rounded-lg bg-purple-500/10 px-3 py-1.5 border border-purple-500/30">
            <span className="text-xs">🧬</span>
            <div className="flex flex-col">
              <span className="font-mono text-[9px] uppercase tracking-wider text-purple-300/80 font-bold">
                BPI Matrix
              </span>
              <span className="font-mono text-xs font-black text-purple-400">
                {biomarkers ? biomarkers.bpiOverall : 85} <span className="text-[9px] text-purple-300/60">/100</span>
              </span>
            </div>
          </div>

          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="rounded-lg p-2 text-slate-400 hover:text-cyan-400 hover:bg-white/5 transition-colors cursor-pointer"
            title={soundEnabled ? 'Disable Tactical Audio' : 'Enable Tactical Audio'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-cyan-400" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {/* Omni-Bar Launcher Button */}
          <button
            onClick={onOpenOmniBar}
            className="flex items-center space-x-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 px-3 py-1.5 font-mono text-xs font-bold text-cyan-300 border border-cyan-500/40 shadow-md shadow-cyan-500/20 transition-all cursor-pointer"
          >
            <Terminal className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">CLI</span>
            <kbd className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-cyan-400 border border-cyan-500/30">
              Ctrl+K
            </kbd>
          </button>
        </div>
      </div>

      {/* Mobile Pillar Navigation Bar */}
      <div className="flex lg:hidden overflow-x-auto border-t border-white/5 bg-black/30 px-4 py-2 space-x-2 scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-1.5 whitespace-nowrap rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:bg-white/5'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
