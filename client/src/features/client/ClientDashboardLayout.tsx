import React, { useState, useEffect } from 'react';
import { IClientUser } from '../../types';
import { ClientDailyLogger } from './ClientDailyLogger';
import { YogaStudio } from './YogaStudio';
import { AthleteProfile } from './AthleteProfile';
import { ClientLogHistory } from './ClientLogHistory';
import { ArrowLeft, Dumbbell, Flame, Apple, Sparkles, BrainCircuit, Trophy, ChevronRight } from 'lucide-react';
import { soundFx } from '../../utils/audio';
import { submitDailyLog } from '../../services/api';
import { getLocalTodayStr } from '../../utils/date';
import { ComplianceBadge } from '../../components/ComplianceBadge';
import { FloatingWorkoutDock, ClientDockTab } from '../../components/FloatingWorkoutDock';

import { ClientCardioDashboard } from './ClientCardioDashboard';
import { ClientNutritionDashboard } from './ClientNutritionDashboard';

interface ClientDashboardLayoutProps {
  client: IClientUser;
  onLogSaved?: () => void;
}

type TabType = ClientDockTab;

export const ClientDashboardLayout: React.FC<ClientDashboardLayoutProps> = ({ client, onLogSaved }) => {
  const [activeTab, setActiveTab] = useState<TabType>('hub');

  const loggedDays = client?.compliance?.loggedDaysCount ?? 0;
  const totalKm = client?.compliance?.totalKmRan ?? 0;
  const estimatedKcal = Math.round(totalKm * 65 + loggedDays * 220);
  const currentStreak = client?.compliance?.streak ?? client?.streak ?? 0;

  const handleCompleteSession = async (session: {
    type: 'flexibility' | 'mobility' | 'recovery' | 'flow';
    title: string;
    duration: number;
  }) => {
    try {
      const todayStr = getLocalTodayStr();
      const formData = new FormData();
      formData.append('clientId', client._id);
      formData.append('date', todayStr);
      formData.append(
        'yoga',
        JSON.stringify({
          title: session.title,
          durationMinutes: session.duration,
          type: session.type,
          notes: 'Completed in Aura Studio',
        })
      );
      await submitDailyLog(formData);
      onLogSaved?.();
    } catch (err) {
      console.error('Failed to log studio session:', err);
    }
  };

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.tab) {
        setActiveTab(event.state.tab);
      } else {
        setActiveTab('hub');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleTabChange = (tab: TabType) => {
    soundFx.playTapSound();
    setActiveTab(tab);

    if (tab === 'hub') {
      window.history.pushState({ tab: 'hub' }, '', '/');
    } else {
      window.history.pushState({ tab }, '', `#${tab}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const portals = [
    { id: 'hub', label: 'Hub', icon: BrainCircuit, image: null, color: 'text-emerald-400' },
    { id: 'workout', label: 'Weight Training', icon: Dumbbell, image: '/weight_training_portal_1786600262335.jpg', color: 'text-indigo-400' },
    { id: 'cardio', label: 'Cardio', icon: Flame, image: '/cardio_portal_1786600827157.jpg', color: 'text-rose-400' },
    { id: 'nutrition', label: 'Nutrition', icon: Apple, image: '/nutrition_portal_1786600857872.jpg', color: 'text-emerald-400' },
    { id: 'yoga', label: 'Yoga & Zumba', icon: Sparkles, image: '/yoga_ai_portal_1786601101378.jpg', color: 'text-violet-400' },
    { id: 'profile', label: 'Profile', icon: Trophy, image: '/profile_portal_1786602132695.jpg', color: 'text-amber-400' },
  ] as const;

  return (
    <div className="w-full flex flex-col animate-fade-in-up min-h-screen pb-28">
      {/* Top Navigation when inside a sub-module */}
      {activeTab !== 'hub' && (
        <div className="sticky top-14 sm:top-16 z-30 w-full bg-[var(--bg-glass-elevated)] backdrop-blur-2xl border-b border-[var(--border-subtle)] px-2 py-2.5 md:px-4 md:py-3 rounded-2xl mb-4 shadow-sm">
          <div className="flex items-center gap-2 md:gap-3 overflow-x-auto snap-x no-scrollbar max-w-6xl mx-auto">
            <button
              onClick={() => handleTabChange('hub')}
              className="flex-shrink-0 snap-start flex items-center justify-center w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-1)] transition-colors"
              title="Back to Athlete Hub"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {portals
              .filter((p) => p.id !== 'hub')
              .map((portal) => (
                <button
                  key={portal.id}
                  onClick={() => handleTabChange(portal.id as TabType)}
                  className={`flex-shrink-0 snap-start relative overflow-hidden rounded-2xl border transition-all duration-300 w-32 md:w-40 h-11 md:h-12 flex items-center px-3 ${
                    activeTab === portal.id
                      ? 'border-emerald-400 ring-2 ring-emerald-500/30 shadow-lg'
                      : 'border-[var(--border-subtle)] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url('${portal.image}')` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/65 to-black/40" />
                  <div className="relative z-10 flex items-center gap-2">
                    <portal.icon className={`w-4 h-4 ${portal.color}`} />
                    <span className="text-[11px] md:text-xs font-bold text-white tracking-wide truncate">
                      {portal.label}
                    </span>
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 w-full pb-8 relative">
        {activeTab === 'hub' && (
          <div className="animate-scale-in">
            {/* Header for Hub */}
            <div className="text-center mb-8 px-4 mt-4 md:mt-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold mb-3">
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>{currentStreak} Day Active Streak</span>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[var(--text-primary)] tracking-tight mb-2">
                Welcome back, {client.name.split(' ')[0]}
              </h1>
              <p className="text-sm md:text-base text-[var(--text-secondary)] font-medium">
                {client.fitnessGoal || 'Select a module to continue your training'}
              </p>
            </div>

            {/* Weekly Telemetry Summary */}
            <div className="max-w-6xl mx-auto px-2 sm:px-4 mb-6">
              <div className="glass-card-elevated p-5 sm:p-6 rounded-[2rem] border border-[var(--border-medium)] flex flex-col lg:flex-row items-center justify-between gap-5">
                <div className="flex items-center gap-4 w-full lg:w-auto">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-500 dark:text-emerald-400 shrink-0">
                    <Flame className="w-6 h-6 animate-flame" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">Weekly Telemetry</h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                      {client.coachName ? `Synced with ${client.coachName}` : '7-day live adherence & volume'}
                    </p>
                  </div>
                </div>

                {client.compliance?.weeklyHistory && client.compliance.weeklyHistory.length > 0 && (
                  <ComplianceBadge
                    score={client.compliance.score}
                    tier={client.compliance.tier}
                    weeklyHistory={client.compliance.weeklyHistory}
                    showDetails
                    size="sm"
                  />
                )}

                <div className="flex items-center gap-6 sm:gap-8 w-full lg:w-auto justify-around lg:justify-end">
                  <div className="text-center">
                    <p className="text-2xl font-black font-mono text-[var(--text-primary)]">{loggedDays}</p>
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Days Logged</p>
                  </div>
                  <div className="w-px h-10 bg-[var(--border-subtle)]" />
                  <div className="text-center">
                    <p className="text-2xl font-black font-mono text-[var(--text-primary)]">{totalKm} km</p>
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Cardio Dist</p>
                  </div>
                  <div className="w-px h-10 bg-[var(--border-subtle)]" />
                  <div className="text-center">
                    <p className="text-2xl font-black font-mono text-[var(--text-primary)]">{estimatedKcal}</p>
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Est. Kcal</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 px-2 sm:px-4 w-full max-w-6xl mx-auto">
              {/* Weight Training */}
              <button
                onClick={() => handleTabChange('workout')}
                className="group text-left p-5 md:p-8 rounded-[2rem] relative overflow-hidden transition-all duration-300 glass-card-interactive md:col-span-2 min-h-[200px] md:min-h-[240px] flex flex-col justify-end border border-[var(--border-subtle)]"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-75 group-hover:opacity-90 group-hover:scale-105 transition-all duration-700"
                  style={{ backgroundImage: `url('/weight_training_portal_1786600262335.jpg')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
                <div className="animate-float-slow absolute top-4 right-4 md:top-6 md:right-6 p-2.5 md:p-4 bg-black/40 rounded-xl md:rounded-2xl border border-white/15 shadow-xl backdrop-blur-xl group-hover:scale-110 transition-transform duration-500">
                  <Dumbbell className="w-5 h-5 md:w-8 md:h-8 text-indigo-400" />
                </div>
                <div className="relative z-10 pr-12 md:pr-0">
                  <h3 className="text-2xl md:text-3xl font-black text-white mb-1.5 md:mb-2 tracking-tight">Weight Training</h3>
                  <p className="text-white/85 font-medium text-xs md:text-base max-w-sm line-clamp-2 md:line-clamp-none">
                    Track heavy lifts, voice debriefs, and progressive overload.
                  </p>
                </div>
              </button>

              {/* Cardio & Movement */}
              <button
                onClick={() => handleTabChange('cardio')}
                className="group text-left p-5 md:p-8 rounded-[2rem] relative overflow-hidden transition-all duration-300 glass-card-interactive min-h-[200px] md:min-h-[240px] flex flex-col justify-end border border-[var(--border-subtle)]"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-75 group-hover:opacity-90 group-hover:scale-105 transition-all duration-700"
                  style={{ backgroundImage: `url('/cardio_portal_1786600827157.jpg')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
                <div className="animate-float-reverse absolute top-4 right-4 md:top-6 md:right-6 p-2.5 md:p-4 bg-black/40 rounded-xl md:rounded-2xl border border-white/15 shadow-xl backdrop-blur-xl group-hover:scale-110 transition-transform duration-500">
                  <Flame className="w-5 h-5 md:w-8 md:h-8 text-rose-400" />
                </div>
                <div className="relative z-10 pr-12 md:pr-0">
                  <h3 className="text-xl md:text-2xl font-bold text-white mb-1.5 md:mb-2 tracking-tight">Cardio &amp; Movement</h3>
                  <p className="text-white/85 font-medium text-xs md:text-base line-clamp-2 md:line-clamp-none">
                    Heart rate, incline tread, and conditioning logs.
                  </p>
                </div>
              </button>

              {/* Nutrition & Macros */}
              <button
                onClick={() => handleTabChange('nutrition')}
                className="group text-left p-5 md:p-8 rounded-[2rem] relative overflow-hidden transition-all duration-300 glass-card-interactive min-h-[200px] md:min-h-[240px] flex flex-col justify-end border border-[var(--border-subtle)]"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-75 group-hover:opacity-90 group-hover:scale-105 transition-all duration-700"
                  style={{ backgroundImage: `url('/nutrition_portal_1786600857872.jpg')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
                <div className="animate-float-slow absolute top-4 right-4 md:top-6 md:right-6 p-2.5 md:p-4 bg-black/40 rounded-xl md:rounded-2xl border border-white/15 shadow-xl backdrop-blur-xl group-hover:scale-110 transition-transform duration-500">
                  <Apple className="w-5 h-5 md:w-8 md:h-8 text-emerald-400" />
                </div>
                <div className="relative z-10 pr-12 md:pr-0">
                  <h3 className="text-xl md:text-2xl font-bold text-white mb-1.5 md:mb-2 tracking-tight">Nutrition &amp; Macros</h3>
                  <p className="text-white/85 font-medium text-xs md:text-base line-clamp-2 md:line-clamp-none">
                    Fuel your body. Track meals, protein, and calories.
                  </p>
                </div>
              </button>

              {/* Yoga, AI Pose Coach & Zumba */}
              <button
                onClick={() => handleTabChange('yoga')}
                className="group text-left p-5 md:p-8 rounded-[2rem] relative overflow-hidden transition-all duration-300 glass-card-interactive md:col-span-2 min-h-[200px] md:min-h-[240px] flex flex-col justify-end border border-[var(--border-subtle)]"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-75 group-hover:opacity-90 group-hover:scale-105 transition-all duration-700"
                  style={{ backgroundImage: `url('/yoga_ai_portal_1786601101378.jpg')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />

                <div className="absolute top-4 right-4 md:top-6 md:right-6 flex gap-2 md:gap-3">
                  <div className="animate-float-slow p-2.5 md:p-4 bg-black/40 rounded-xl md:rounded-2xl border border-white/15 shadow-xl backdrop-blur-xl hidden sm:block">
                    <Sparkles className="w-5 h-5 md:w-8 md:h-8 text-cyan-400" />
                  </div>
                  <div className="animate-float-reverse p-2.5 md:p-4 bg-black/40 rounded-xl md:rounded-2xl border border-white/15 shadow-xl backdrop-blur-xl">
                    <BrainCircuit className="w-5 h-5 md:w-8 md:h-8 text-violet-400" />
                  </div>
                </div>

                <div className="relative z-10 pr-12 md:pr-0">
                  <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-1.5 md:mb-2">
                    <h3 className="text-2xl md:text-3xl font-black text-white tracking-tight">Mind &amp; Body Studio</h3>
                    <span className="px-2.5 py-0.5 md:px-3 md:py-1 bg-violet-500/30 text-violet-200 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-wider border border-violet-400/40 whitespace-nowrap">
                      AI Pose + Zumba
                    </span>
                  </div>
                  <p className="text-white/85 font-medium text-xs md:text-base max-w-md line-clamp-2 md:line-clamp-none">
                    Real-time MoveNet Thunder posture alignment, meditation, and live Zumba booking.
                  </p>
                </div>
              </button>

              {/* Athlete Profile & History */}
              <button
                onClick={() => handleTabChange('profile')}
                className="group text-left p-5 md:p-8 rounded-[2rem] relative overflow-hidden transition-all duration-300 glass-card-interactive lg:col-span-3 min-h-[160px] md:min-h-[200px] flex flex-col justify-end border border-[var(--border-subtle)]"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-75 group-hover:opacity-90 group-hover:scale-105 transition-all duration-700"
                  style={{ backgroundImage: `url('/profile_portal_1786602132695.jpg')` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />
                <div className="animate-float-slow absolute right-4 top-1/2 -translate-y-1/2 p-4 md:p-6 bg-black/40 rounded-2xl md:rounded-[2rem] border border-white/15 shadow-xl backdrop-blur-xl hidden sm:block">
                  <Trophy className="w-8 h-8 md:w-12 md:h-12 text-amber-400" />
                </div>
                <div className="relative z-10 flex items-center justify-between">
                  <div className="pr-12 md:pr-32">
                    <h3 className="text-2xl md:text-3xl font-black text-white mb-1.5 md:mb-2 tracking-tight">Athlete Profile</h3>
                    <p className="text-white/85 font-medium text-xs md:text-base max-w-2xl line-clamp-2 md:line-clamp-none">
                      View Trophy Room, total lifting volume, nutrition gallery, and log history.
                    </p>
                  </div>
                  <ChevronRight className="w-6 h-6 md:w-8 md:h-8 text-amber-400 group-hover:translate-x-2 transition-transform duration-300 sm:hidden absolute right-0" />
                </div>
              </button>
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto md:px-4">
          {activeTab === 'workout' && <ClientDailyLogger client={client} onLogSaved={onLogSaved} />}
          {activeTab === 'cardio' && <ClientCardioDashboard client={client} onLogSaved={onLogSaved} />}
          {activeTab === 'nutrition' && <ClientNutritionDashboard client={client} onLogSaved={onLogSaved} />}
          {activeTab === 'yoga' && <YogaStudio onCompleteSession={handleCompleteSession} />}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <AthleteProfile client={client} />
              <ClientLogHistory client={client} />
            </div>
          )}
        </div>
      </div>

      {/* Persistent Floating Command Dock & Rest Timer */}
      <FloatingWorkoutDock activeTab={activeTab} onSelectTab={handleTabChange} />
    </div>
  );
};
