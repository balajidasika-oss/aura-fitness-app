import React, { useState, useEffect } from 'react';
import { IClientUser, IDailyLog } from '../../types';
import { fetchLogHistory } from '../../services/api';
import { GamificationDashboard } from './GamificationDashboard';
import { Utensils, Mic, Calendar, Image as ImageIcon } from 'lucide-react';
import { formatLocalDate } from '../../utils/date';

interface AthleteProfileProps {
  client: IClientUser;
}

export const AthleteProfile: React.FC<AthleteProfileProps> = ({ client }) => {
  const [logs, setLogs] = useState<IDailyLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasZumbaBooking, setHasZumbaBooking] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        const [history, bookingsRes] = await Promise.all([
          fetchLogHistory(client._id),
          fetch(`/api/zumba/bookings/${client._id}`)
            .then((r) => r.json())
            .catch(() => ({ success: false, data: [] })),
        ]);
        if (mounted) {
          setLogs(history);
          const confirmed = Array.isArray(bookingsRes?.data)
            ? bookingsRes.data.some((b: any) => b.status === 'confirmed')
            : false;
          setHasZumbaBooking(confirmed || localStorage.getItem('aura_zumba_booked') === 'true');
        }
      } catch (err) {
        console.error('Failed to load history for profile', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    loadData();
    return () => {
      mounted = false;
    };
  }, [client._id]);

  const allMeals = logs.flatMap((log) => log.meals || []);
  const voiceNotes = logs.filter((log) => Boolean(log.voiceNoteUrl || log.audioVoiceNoteUrl));

  const yogaCompleted =
    logs.some((l) => Boolean(l.yoga) && !l.yoga?.title?.startsWith('Zumba:')) ||
    localStorage.getItem('aura_yoga_completed') === 'true';
  const zumbaCompleted =
    hasZumbaBooking || logs.some((l) => Boolean(l.yoga?.title?.startsWith('Zumba:')));

  const totalRepsVolume = logs.reduce(
    (sum, l) =>
      sum +
      (l.workout?.totalWorkoutReps ||
        l.workout?.muscleGroups?.reduce((a, mg) => a + (mg.totalMuscleReps || 0), 0) ||
        0),
    0
  );

  const bestPoseAccuracy = Number(localStorage.getItem('aura_best_pose_accuracy') || 0);

  return (
    <div className="w-full space-y-6 pb-20 md:pb-0 animate-fade-in-up">
      <GamificationDashboard
        yogaCompleted={yogaCompleted}
        zumbaCompleted={zumbaCompleted}
        streak={client.compliance?.streak || client.streak || 0}
        totalLogsSubmitted={logs.length || client.totalLogsSubmitted || 0}
        totalRepsVolume={totalRepsVolume}
        bestPoseAccuracy={bestPoseAccuracy}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Meal Gallery Section */}
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2 mb-4">
            <Utensils className="w-5 h-5 text-emerald-400" />
            Nutrition Gallery
          </h3>
          {isLoading ? (
            <div className="animate-pulse flex gap-2 overflow-x-auto">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-24 h-24 rounded-2xl bg-[var(--bg-surface-1)] shrink-0" />
              ))}
            </div>
          ) : allMeals.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {allMeals.slice(0, 9).map((meal, idx) => (
                <div key={idx} className="aspect-square rounded-xl overflow-hidden relative group border border-[var(--border-subtle)]">
                  <img
                    src={meal.photoUrl || meal.imagePath}
                    alt={meal.caption || meal.name || 'Meal'}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-1 text-center">
                    <span className="text-[10px] font-bold text-white uppercase tracking-wider">{meal.type}</span>
                    {meal.calories ? (
                      <span className="text-[9px] text-emerald-300 font-mono">{meal.calories} kcal</span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-8 flex flex-col items-center justify-center text-center">
              <ImageIcon className="w-8 h-8 text-[var(--text-secondary)] mb-3 opacity-50" />
              <p className="text-[var(--text-secondary)] text-sm font-medium">No meals uploaded yet.</p>
            </div>
          )}
        </div>

        {/* Voice Messages Section */}
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2 mb-4">
            <Mic className="w-5 h-5 text-rose-400" />
            Voice Check-ins
          </h3>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-[var(--bg-surface-1)] animate-pulse" />
              ))}
            </div>
          ) : voiceNotes.length > 0 ? (
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
              {voiceNotes.map((log, idx) => (
                <div key={log._id || idx} className="surface-card rounded-xl p-3 flex items-center justify-between gap-2 border border-[var(--border-subtle)]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                      <Mic className="w-4 h-4 text-rose-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)] truncate">Check-in Audio</p>
                      <p className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatLocalDate(log.date, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <audio src={log.voiceNoteUrl || log.audioVoiceNoteUrl} controls className="h-8 w-32 md:w-44 outline-none shrink-0" />
                </div>
              ))}
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-8 flex flex-col items-center justify-center text-center">
              <Mic className="w-8 h-8 text-[var(--text-secondary)] mb-3 opacity-50" />
              <p className="text-[var(--text-secondary)] text-sm font-medium">No voice check-ins yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
