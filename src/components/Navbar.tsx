import React from 'react';
import {
  Sparkles,
  Zap,
  Dumbbell,
  Utensils,
  Wallet,
  Activity,
  Volume2,
  VolumeX,
  Search,
  LayoutDashboard,
  Music2,
  PersonStanding,
  UsersRound,
} from 'lucide-react';
import type { DopamineWalletState } from '../types';
import { InstallAppButton } from './InstallAppButton';
import type { AuthUser } from '../services/api';

interface NavbarProps {
  activeTab: 'today' | 'execution' | 'workout' | 'nutrition' | 'finance' | 'biomarkers' | 'zumba' | 'yoga' | 'connections';
  setActiveTab: (tab: 'today' | 'execution' | 'workout' | 'nutrition' | 'finance' | 'biomarkers' | 'zumba' | 'yoga' | 'connections') => void;
  user: AuthUser;
  wallet: DopamineWalletState | null;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  onOpenOmniBar: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  user,
  wallet,
  soundEnabled,
  setSoundEnabled,
  onOpenOmniBar,
  onLogout,
}) => {
  const tabs = [
    { id: 'today', label: 'Today', icon: LayoutDashboard, color: 'text-teal-400' },
    { id: 'execution', label: 'Focus Flow', icon: Zap, color: 'text-cyan-400' },
    { id: 'workout', label: 'Strength', icon: Dumbbell, color: 'text-indigo-400' },
    { id: 'nutrition', label: 'Fuel', icon: Utensils, color: 'text-emerald-400' },
    { id: 'finance', label: 'Runway', icon: Wallet, color: 'text-amber-400' },
    { id: 'biomarkers', label: 'Readiness', icon: Activity, color: 'text-rose-400' },
    { id: 'zumba', label: 'Zumba Videos', icon: Music2, color: 'text-fuchsia-400' },
    { id: 'yoga', label: 'Yoga', icon: PersonStanding, color: 'text-violet-400' },
    { id: 'connections', label: user.role === 'athlete' ? 'Coaches' : 'Athletes', icon: UsersRound, color: 'text-sky-400' },
  ] as const;

  return (
    <header className="sticky top-4 z-40 px-4 max-w-7xl mx-auto mb-6">
      <div className="nav-pill rounded-2xl px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
        {/* Brand Logo & Tag */}
        <div 
          onClick={() => setActiveTab('today')}
          className="flex items-center space-x-2.5 cursor-pointer select-none shrink-0"
        >
          <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shadow-md shadow-cyan-500/20">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-black tracking-tight text-white leading-none font-mono">
              LIFESYNC <span className="text-cyan-400 text-xs font-semibold">OS</span>
            </div>
            <div className="text-[10px] text-slate-400 leading-none mt-0.5">
              Human Performance Engine
            </div>
          </div>
        </div>

        {/* Center Pill Navigation */}
        <nav className="flex items-center space-x-1 overflow-x-auto no-scrollbar py-0.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white/10 text-white shadow-sm border border-white/15'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? tab.color : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Tools: OmniBar (Cmd+K), Audio, Wallet */}
        <div className="flex items-center space-x-2 shrink-0">
          {/* OmniBar Quick Launcher */}
          <button
            onClick={onOpenOmniBar}
            className="flex items-center space-x-1.5 rounded-xl bg-white/5 hover:bg-white/10 px-2.5 py-1.5 text-xs text-slate-300 border border-white/5 transition-all cursor-pointer"
            title="Open Command Palette (⌘K)"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <kbd className="hidden md:inline-block font-mono text-[10px] bg-black/40 px-1.5 py-0.5 rounded text-slate-400 border border-white/10">
              ⌘K
            </kbd>
          </button>
          <InstallAppButton />
          <button onClick={onLogout} className="rounded-lg px-2 py-2 text-xs text-slate-300 hover:bg-white/10">Sign out</button>

          {/* Audio Haptic Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="rounded-xl bg-white/5 hover:bg-white/10 p-1.5 text-slate-400 hover:text-white transition-all cursor-pointer"
            title={soundEnabled ? 'Mute Procedural Audio' : 'Enable Procedural Audio'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {/* Dopamine Vault Pill */}
          <div className="hidden sm:flex items-center space-x-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 font-mono text-xs text-amber-300 font-bold">
            <span>{wallet?.balance ?? 0}</span>
            <span className="text-[10px] text-amber-400/80 font-normal">DP</span>
          </div>
        </div>
      </div>
    </header>
  );
};
