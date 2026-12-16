import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { Play, Pause, RotateCcw, Heart, Sparkles, Activity, Clock, ScanEye, ArrowLeft, CheckCircle2, Star, Flame, Users, CalendarDays, ChevronRight, BookOpen, Loader2, AlertCircle, RefreshCw, Trophy, Zap, Timer, XCircle } from 'lucide-react';
import { soundFx } from '../../utils/audio';
import { formatLocalDate } from '../../utils/date';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const AIPoseCoach = lazy(() =>
  import('./AIPoseCoach').then((m) => ({ default: m.AIPoseCoach }))
);

// ─── Zumba API Interfaces ───────────────────────────────────────────────────

interface IZumbaClass {
  id: string;
  title: string;
  instructor: string;
  instructorBio: string;
  instructorAvatar: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  style: string;
  description: string;
  thumbnail: string;
  maxCapacity: number;
  caloriesBurn: number;
  rating: number;
  reviewCount: number;
}

interface IZumbaSlot {
  id: string;
  classId: string;
  date: string;
  time: string;
  dayLabel: string;
  spotsAvailable: number;
  totalSpots: number;
}

interface IZumbaBooking {
  id: string;
  classId: string;
  className: string;
  instructorName: string;
  slotId: string;
  date: string;
  time: string;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  confirmationCode: string;
}

// ─── Zumba API Helpers ──────────────────────────────────────────────────────

async function fetchZumbaClasses(): Promise<IZumbaClass[]> {
  const r = await fetch('/api/zumba/classes');
  const j = await r.json();
  return j.success ? j.data : [];
}

async function fetchZumbaSchedule(classId: string): Promise<IZumbaSlot[]> {
  const r = await fetch(`/api/zumba/schedule?classId=${classId}`);
  const j = await r.json();
  return j.success ? j.data : [];
}

async function bookZumbaClass(payload: {
  clientId: string;
  clientName: string;
  classId: string;
  slotId: string;
  date: string;
  time: string;
}): Promise<IZumbaBooking> {
  const r = await fetch('/api/zumba/book', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const j = await r.json();
  if (!j.success) throw new Error(j.message || 'Booking failed');
  return j.data;
}

async function fetchMyBookings(clientId: string): Promise<IZumbaBooking[]> {
  const r = await fetch(`/api/zumba/bookings/${clientId}`);
  const j = await r.json();
  return j.success ? j.data : [];
}

async function cancelZumbaBooking(bookingId: string, clientId: string): Promise<void> {
  const r = await fetch(`/api/zumba/bookings/${bookingId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.success) {
    throw new Error(j.message || 'Could not cancel booking.');
  }
}

// ─── Static Data ────────────────────────────────────────────────────────────

interface YogaStudioProps {
  onCompleteSession?: (details: { type: 'flow' | 'mobility' | 'flexibility' | 'recovery'; title: string; duration: number; videoUrl?: string }) => void;
}

const YOGA_ASANAS = [
  { name: 'Sun Salutation (Surya Namaskar)', benefits: 'Complete body workout. Improves circulation and flexibility.', duration: '2 Min (3 Rounds)', image: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&q=80&w=600' },
  { name: 'Downward Dog (Adho Mukha Svanasana)', benefits: 'Stretches hamstrings, calves, and spine. Builds upper body strength.', duration: '60s', image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=600' },
  { name: 'Warrior II (Virabhadrasana II)', benefits: 'Strengthens legs and ankles. Opens hips and chest.', duration: '45s/side', image: 'https://images.unsplash.com/photo-1599901860904-17e6ed7083a0?auto=format&fit=crop&q=80&w=600' },
  { name: 'Tree Pose (Vrksasana)', benefits: 'Improves balance and focus. Strengthens thighs and core.', duration: '30s/side', image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=600' },
  { name: 'Plank Pose (Kumbhakasana)', benefits: 'Strengthens the core, arms, and wrists. Improves posture.', duration: '45s', image: 'https://images.unsplash.com/photo-1566501206188-5dd0cf160a0e?auto=format&fit=crop&q=80&w=600' },
  { name: 'Cobra Pose (Bhujangasana)', benefits: 'Strengthens the spine. Stretches chest and lungs.', duration: '30s', image: 'https://images.unsplash.com/photo-1593164842264-854604db2260?auto=format&fit=crop&q=80&w=600' },
  { name: 'Triangle Pose (Trikonasana)', benefits: 'Stretches and strengthens the thighs, knees, and ankles.', duration: '40s/side', image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=600' },
  { name: 'Bridge Pose (Setu Bandhasana)', benefits: 'Calms the brain. Stretches chest, neck, and spine.', duration: '45s', image: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&q=80&w=600' },
  { name: 'Childs Pose (Balasana)', benefits: 'Rests the lower back. Calms the mind and central nervous system.', duration: '90s', image: 'https://images.unsplash.com/photo-1508704019882-f9cf40e475b4?auto=format&fit=crop&q=80&w=600' },
];

// ─── Difficulty Helpers ──────────────────────────────────────────────────────

function difficultyColor(d: IZumbaClass['difficulty']) {
  if (d === 'Beginner') return { pill: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-400' };
  if (d === 'Intermediate') return { pill: 'bg-amber-500/20 text-amber-400 border-amber-500/30', dot: 'bg-amber-400' };
  return { pill: 'bg-rose-500/20 text-rose-400 border-rose-500/30', dot: 'bg-rose-400' };
}

function renderStars(rating: number) {
  return Array.from({ length: 5 }, (_, i) => (
    <Star
      key={i}
      className={`w-3 h-3 ${i < Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-[var(--text-muted)]'}`}
    />
  ));
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ZumbaSkeletonCard() {
  return (
    <div className="glass-panel rounded-2xl overflow-hidden animate-pulse">
      <div className="h-44 bg-[var(--bg-surface-2)]" />
      <div className="p-4 space-y-2">
        <div className="h-3 bg-[var(--bg-surface-2)] rounded w-3/4" />
        <div className="h-2.5 bg-[var(--bg-surface-2)] rounded w-1/2" />
        <div className="h-8 bg-[var(--bg-surface-2)] rounded-xl mt-3" />
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export const YogaStudio: React.FC<YogaStudioProps> = ({ onCompleteSession }) => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'yoga' | 'meditation' | 'zumba'>('yoga');

  // Meditation Timer State
  const [meditationTimeRemaining, setMeditationTimeRemaining] = useState(300);
  const [isMeditating, setIsMeditating] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState(300);

  // AI Coach State
  const [aiCoachAsana, setAiCoachAsana] = useState<{ name: string; image: string; duration: string; benefits: string } | null>(null);

  // Refs for timer
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Zumba Flow State ─────────────────────────────────────────────────────
  type ZumbaStep = 'discover' | 'details' | 'schedule' | 'book' | 'confirm' | 'myBookings';
  const [zumbaStep, setZumbaStep] = useState<ZumbaStep>('discover');
  const [zumbaClasses, setZumbaClasses] = useState<IZumbaClass[]>([]);
  const [zumbaLoading, setZumbaLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState<IZumbaClass | null>(null);
  const [zumbaSlots, setZumbaSlots] = useState<IZumbaSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<IZumbaSlot | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<IZumbaBooking | null>(null);
  const [myBookings, setMyBookings] = useState<IZumbaBooking[]>([]);
  const [myBookingsLoading, setMyBookingsLoading] = useState(false);
  const [zumbaError, setZumbaError] = useState<string>('');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string>('');

  // ── Helpers ───────────────────────────────────────────────────────────────

  const getClientInfo = () => {
    if (currentUser?._id) {
      return { clientId: currentUser._id, clientName: currentUser.name || 'Athlete' };
    }
    try {
      const stored = localStorage.getItem('aura_auth_user');
      if (stored) {
        const u = JSON.parse(stored);
        return { clientId: u._id || 'guest', clientName: u.name || 'Athlete' };
      }
    } catch {}
    return { clientId: 'guest', clientName: 'Athlete' };
  };

  // ── Effects ───────────────────────────────────────────────────────────────

  useEffect(() => {
    if (isMeditating && meditationTimeRemaining > 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setMeditationTimeRemaining((prev) => prev - 1);
      }, 1000);
    } else if (isMeditating && meditationTimeRemaining === 0) {
      setIsMeditating(false);
      soundFx.playCheerSound();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isMeditating, meditationTimeRemaining]);

  useEffect(() => {
    if (activeTab === 'zumba' && zumbaClasses.length === 0) {
      setZumbaLoading(true);
      setZumbaError('');
      fetchZumbaClasses()
        .then(setZumbaClasses)
        .catch(() => setZumbaError('Failed to load classes'))
        .finally(() => setZumbaLoading(false));
    }
  }, [activeTab]);

  // ── Handlers ─────────────────────────────────────────────────────────────

  const toggleMeditation = () => {
    soundFx.playTapSound();
    setIsMeditating(!isMeditating);
  };

  const resetMeditation = () => {
    soundFx.playTapSound();
    setIsMeditating(false);
    setMeditationTimeRemaining(selectedDuration);
  };

  const changeDuration = (mins: number) => {
    soundFx.playTapSound();
    setSelectedDuration(mins * 60);
    setMeditationTimeRemaining(mins * 60);
    setIsMeditating(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleViewClass = (cls: IZumbaClass) => {
    soundFx.playTapSound();
    setSelectedClass(cls);
    setZumbaStep('details');
  };

  const handleGoToSchedule = () => {
    if (!selectedClass) return;
    soundFx.playTapSound();
    setSlotsLoading(true);
    setZumbaSlots([]);
    setSelectedSlot(null);
    setZumbaStep('schedule');
    fetchZumbaSchedule(selectedClass.id)
      .then(setZumbaSlots)
      .catch(() => setZumbaError('Failed to load schedule'))
      .finally(() => setSlotsLoading(false));
  };

  const handleConfirmBooking = async () => {
    if (!selectedClass || !selectedSlot) return;
    soundFx.playTapSound();
    setIsBooking(true);
    setBookingError('');
    const { clientId, clientName } = getClientInfo();
    try {
      const booking = await bookZumbaClass({
        clientId,
        clientName,
        classId: selectedClass.id,
        slotId: selectedSlot.id,
        date: selectedSlot.date,
        time: selectedSlot.time,
      });
      setConfirmedBooking(booking);
      try {
        localStorage.setItem('aura_zumba_booked', 'true');
      } catch {}
      soundFx.playSuccessChime?.() ?? soundFx.playCheerSound();
      showToast(`Booked ${selectedClass.title} (${booking.confirmationCode})`, 'success');
      setZumbaStep('confirm');
    } catch (err: any) {
      setBookingError(err.message || 'Booking failed. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  const handleLoadMyBookings = () => {
    soundFx.playTapSound();
    setMyBookingsLoading(true);
    const { clientId } = getClientInfo();
    fetchMyBookings(clientId)
      .then(setMyBookings)
      .catch(() => {})
      .finally(() => setMyBookingsLoading(false));
    setZumbaStep('myBookings');
  };

  const handleCancelBooking = async (bookingId: string) => {
    soundFx.playTapSound();
    try {
      const { clientId } = getClientInfo();
      await cancelZumbaBooking(bookingId, clientId);
      setMyBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
      );
      showToast('Booking cancelled.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Could not cancel booking', 'error');
    }
  };

  const handleRetryClasses = () => {
    setZumbaError('');
    setZumbaLoading(true);
    fetchZumbaClasses()
      .then(setZumbaClasses)
      .catch(() => setZumbaError('Failed to load classes'))
      .finally(() => setZumbaLoading(false));
  };

  // Group slots by dayLabel
  const slotsByDay = zumbaSlots.reduce<Record<string, IZumbaSlot[]>>((acc, slot) => {
    if (!acc[slot.dayLabel]) acc[slot.dayLabel] = [];
    acc[slot.dayLabel].push(slot);
    return acc;
  }, {});

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-4xl mx-auto pb-24 md:pb-8 animate-fade-in-up">
      <div className="glass-card-elevated rounded-2xl overflow-hidden relative shadow-2xl border-[var(--border-subtle)] min-h-[calc(100vh-140px)]">
        {/* Background Mesh */}
        <div className="absolute inset-0 bg-white/20 opacity-30 pointer-events-none transition-opacity group-hover:opacity-50" />
        {aiCoachAsana && (
          <Suspense
            fallback={
              <div className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-xl flex flex-col items-center justify-center gap-3 text-white">
                <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                <p className="text-sm font-bold">Loading AI Pose Coach…</p>
              </div>
            }
          >
            <AIPoseCoach
              targetAsana={aiCoachAsana}
              onClose={() => setAiCoachAsana(null)}
              onComplete={(asana) => {
                setAiCoachAsana(null);
                try {
                  localStorage.setItem('aura_yoga_completed', 'true');
                } catch {}
                showToast(`Completed ${asana.name}!`, 'success');
                if (onCompleteSession) {
                  onCompleteSession({
                    type: 'mobility',
                    title: `Yoga Asana: ${asana.name}`,
                    duration: Math.ceil(parseInt(asana.duration) / 60) || 2,
                  });
                }
              }}
            />
          </Suspense>
        )}

        {/* Studio Header */}
        <div className="relative z-10 bg-gradient-to-r from-indigo-500/15 to-purple-500/15 p-5 border-b border-[var(--border-subtle)]">
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2 text-[var(--text-primary)]">
            <Sparkles className="w-5 h-5 text-violet-500 dark:text-violet-400" />
            Mind &amp; Body Studio
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-medium tracking-wide">Holistic wellness, yoga posture AI, meditation, and live dance.</p>
        </div>

        {/* Tabs */}
        <div className="relative z-10 flex border-b border-[var(--border-subtle)] p-2 gap-2 bg-transparent shadow-inner">
          <button
            onClick={() => { soundFx.playTapSound(); setActiveTab('yoga'); }}
            className={`flex-1 py-2.5 rounded-2xl text-[11px] font-bold tracking-tight transition-all duration-300 flex items-center justify-center gap-1.5 border ${
              activeTab === 'yoga' ? 'bg-[var(--bg-surface-1)] text-[var(--text-primary)] border-[var(--border-medium)] shadow-sm' : 'text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-surface-1)]'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" /> Yoga Asanas
          </button>
          <button
            onClick={() => { soundFx.playTapSound(); setActiveTab('meditation'); }}
            className={`flex-1 py-2.5 rounded-2xl text-[11px] font-bold tracking-tight transition-all duration-300 flex items-center justify-center gap-1.5 border ${
              activeTab === 'meditation' ? 'bg-[var(--bg-surface-1)] text-[var(--text-primary)] border-[var(--border-medium)] shadow-sm' : 'text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-surface-1)]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" /> Meditation
          </button>
          <button
            onClick={() => { soundFx.playTapSound(); setActiveTab('zumba'); }}
            className={`flex-1 py-2.5 rounded-2xl text-[11px] font-bold tracking-tight transition-all duration-300 flex items-center justify-center gap-1.5 border ${
              activeTab === 'zumba' ? 'bg-pink-500/20 text-pink-600 dark:text-pink-300 border-pink-500/40 shadow-sm' : 'text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-surface-1)]'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-pink-500 dark:text-pink-400" /> Zumba Class
          </button>
        </div>

        {/* Content Area */}
        <div className="p-4 space-y-4">

          {/* ═══ YOGA TAB ═══ */}
          {activeTab === 'yoga' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Follow these foundational asanas to improve flexibility, balance, and core strength. Breathe deeply through each posture.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {YOGA_ASANAS.map((asana, idx) => (
                  <div key={idx} className="glass-panel rounded-2xl overflow-hidden group hover:border-[var(--border-subtle)] hover:-translate-y-1 transition-all duration-300">
                    <div className="h-36 surface-card relative overflow-hidden">
                      <img
                        src={asana.image}
                        alt={asana.name}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/yoga_ai_portal_1786601101378.jpg';
                        }}
                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-glass)] via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-3 flex items-center gap-2">
                        <div className="text-[10px] font-bold tracking-tight bg-[var(--bg-surface-1)] text-[var(--text-primary)] px-2 py-0.5 rounded">
                          {asana.duration}
                        </div>
                      </div>
                    </div>
                    <div className="p-4 space-y-2">
                      <h4 className="text-sm font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--text-primary)] transition-colors">{asana.name}</h4>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed min-h-[40px]">{asana.benefits}</p>
                      <button
                        onClick={() => {
                          soundFx.playTapSound();
                          setAiCoachAsana(asana);
                        }}
                        className="w-full py-2 rounded-2xl bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-1)] border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition active:scale-95"
                      >
                        <ScanEye className="w-3.5 h-3.5" />
                        Start AI Coach
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═══ MEDITATION TAB ═══ */}
          {activeTab === 'meditation' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 text-center py-4">
              <div className="space-y-2">
                <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">Guided Silent Meditation</h3>
                <p className="text-xs text-[var(--text-secondary)]">Clear your mind. A bell will sound when your session ends.</p>
              </div>

              <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
                <div className={`absolute inset-0 rounded-full border-4 border-[var(--border-subtle)] ${isMeditating ? 'animate-pulse border-[var(--border-subtle)]' : ''}`} />
                <div className="text-5xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums tracking-tighter">
                  {formatTime(meditationTimeRemaining)}
                </div>
              </div>

              <div className="flex justify-center gap-3">
                <button onClick={() => changeDuration(3)} className="px-3 py-1.5 rounded-lg surface-card hover:surface-card text-xs font-bold text-[var(--text-secondary)]">3 Min</button>
                <button onClick={() => changeDuration(5)} className="px-3 py-1.5 rounded-lg surface-card hover:surface-card text-xs font-bold text-[var(--text-secondary)]">5 Min</button>
                <button onClick={() => changeDuration(10)} className="px-3 py-1.5 rounded-lg surface-card hover:surface-card text-xs font-bold text-[var(--text-secondary)]">10 Min</button>
              </div>

              <div className="flex justify-center gap-4 pt-4">
                <button
                  onClick={toggleMeditation}
                  className="w-14 h-14 rounded-full bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-1)] text-[var(--text-primary)] flex items-center justify-center shadow-lg shadow-purple-500/20 transition active:scale-95"
                >
                  {isMeditating ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                </button>
                <button
                  onClick={resetMeditation}
                  className="w-14 h-14 rounded-full surface-card hover:surface-card text-[var(--text-secondary)] flex items-center justify-center transition active:scale-95"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* ═══ ZUMBA TAB ═══ */}
          {activeTab === 'zumba' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 relative z-10">

              {/* ── DISCOVER ── */}
              {zumbaStep === 'discover' && (
                <div className="space-y-5">
                  {/* Header row */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-pink-500/20 flex items-center justify-center">
                          <Heart className="w-3.5 h-3.5 text-pink-400" />
                        </span>
                        Zumba Classes
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Book live sessions with top instructors</p>
                    </div>
                    <button
                      onClick={handleLoadMyBookings}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-pink-500/30 bg-pink-500/10 text-pink-400 text-[11px] font-bold flex items-center gap-1.5 hover:bg-pink-500/20 transition active:scale-95"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      My Bookings
                    </button>
                  </div>

                  {/* Error state */}
                  {zumbaError && (
                    <div className="glass-panel rounded-2xl p-6 text-center space-y-3 border border-rose-500/20">
                      <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
                      <p className="text-sm font-medium text-[var(--text-primary)]">{zumbaError}</p>
                      <button
                        onClick={handleRetryClasses}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-500/20 text-rose-400 text-sm font-bold flex items-center gap-2 mx-auto hover:bg-rose-500/30 transition active:scale-95"
                      >
                        <RefreshCw className="w-4 h-4" /> Retry
                      </button>
                    </div>
                  )}

                  {/* Loading skeleton */}
                  {zumbaLoading && !zumbaError && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <ZumbaSkeletonCard />
                      <ZumbaSkeletonCard />
                      <ZumbaSkeletonCard />
                    </div>
                  )}

                  {/* Class grid */}
                  {!zumbaLoading && !zumbaError && zumbaClasses.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {zumbaClasses.map((cls) => {
                        const dc = difficultyColor(cls.difficulty);
                        return (
                          <div key={cls.id} className="glass-panel rounded-2xl overflow-hidden group hover:-translate-y-1 transition-all duration-300 border border-[var(--border-subtle)] hover:border-pink-500/30">
                            {/* Thumbnail */}
                            <div className="relative h-44 overflow-hidden">
                              <img
                                src={cls.thumbnail}
                                alt={cls.title}
                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                              {/* Style badge */}
                              <span className="absolute top-3 left-3 text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/80 text-white backdrop-blur-sm">
                                {cls.style}
                              </span>
                              {/* Difficulty badge */}
                              <span className={`absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-full border ${dc.pill} backdrop-blur-sm`}>
                                {cls.difficulty}
                              </span>
                              {/* Duration bottom-left */}
                              <div className="absolute bottom-3 left-3 flex items-center gap-1 text-[10px] font-bold text-white">
                                <Timer className="w-3 h-3" />
                                {cls.durationMinutes} min
                              </div>
                              {/* Rating bottom-right */}
                              <div className="absolute bottom-3 right-3 flex items-center gap-1">
                                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                <span className="text-[10px] font-bold text-white">{cls.rating.toFixed(1)}</span>
                              </div>
                            </div>

                            {/* Body */}
                            <div className="p-4 space-y-3">
                              <div>
                                <h4 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-pink-400 transition-colors leading-tight">{cls.title}</h4>
                                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">by {cls.instructor}</p>
                              </div>

                              {/* Stats row */}
                              <div className="flex items-center gap-3 text-[10px] text-[var(--text-secondary)]">
                                <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-orange-400" />{cls.caloriesBurn} kcal</span>
                                <span className="flex items-center gap-1"><Users className="w-3 h-3 text-blue-400" />{cls.maxCapacity} spots</span>
                                <span className="flex items-center gap-1 text-[var(--text-muted)]">({cls.reviewCount} reviews)</span>
                              </div>

                              <button
                                onClick={() => handleViewClass(cls)}
                                className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-pink-500/80 to-rose-500/80 hover:from-pink-500 hover:to-rose-500 text-white text-[12px] font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-lg shadow-pink-500/20"
                              >
                                View Class <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Empty state */}
                  {!zumbaLoading && !zumbaError && zumbaClasses.length === 0 && (
                    <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
                      <Heart className="w-10 h-10 text-pink-400/40 mx-auto" />
                      <p className="text-sm text-[var(--text-muted)]">No classes available right now.</p>
                    </div>
                  )}
                </div>
              )}

              {/* ── DETAILS ── */}
              {zumbaStep === 'details' && selectedClass && (() => {
                const dc = difficultyColor(selectedClass.difficulty);
                return (
                  <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                    {/* Back */}
                    <button
                      onClick={() => { soundFx.playTapSound(); setZumbaStep('discover'); }}
                      className="min-h-[44px] flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm font-medium transition active:scale-95"
                    >
                      <ArrowLeft className="w-4 h-4" /> Back to Classes
                    </button>

                    {/* Hero */}
                    <div className="relative h-52 rounded-2xl overflow-hidden">
                      <img src={selectedClass.thumbnail} alt={selectedClass.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/80 text-white backdrop-blur-sm mr-2">{selectedClass.style}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${dc.pill} backdrop-blur-sm`}>{selectedClass.difficulty}</span>
                        <h3 className="text-xl font-black text-white mt-2 leading-tight">{selectedClass.title}</h3>
                      </div>
                    </div>

                    {/* Instructor */}
                    <div className="glass-panel rounded-2xl p-4 flex items-start gap-4">
                      <img
                        src={selectedClass.instructorAvatar}
                        alt={selectedClass.instructor}
                        className="w-14 h-14 rounded-2xl object-cover border-2 border-pink-500/30 shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedClass.instructor)}&background=ec4899&color=fff`; }}
                      />
                      <div>
                        <p className="text-[10px] text-pink-400 font-bold tracking-widest uppercase">Instructor</p>
                        <p className="text-sm font-bold text-[var(--text-primary)]">{selectedClass.instructor}</p>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed mt-1">{selectedClass.instructorBio}</p>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { icon: <Timer className="w-4 h-4 text-pink-400" />, label: 'Duration', value: `${selectedClass.durationMinutes}m` },
                        { icon: <Flame className="w-4 h-4 text-orange-400" />, label: 'Calories', value: `${selectedClass.caloriesBurn}` },
                        { icon: <Users className="w-4 h-4 text-blue-400" />, label: 'Capacity', value: `${selectedClass.maxCapacity}` },
                        { icon: <Star className="w-4 h-4 text-amber-400 fill-amber-400" />, label: 'Rating', value: `${selectedClass.rating.toFixed(1)}` },
                      ].map((s, i) => (
                        <div key={i} className="glass-panel rounded-xl p-3 text-center space-y-1">
                          <div className="flex justify-center">{s.icon}</div>
                          <p className="text-sm font-black text-[var(--text-primary)]">{s.value}</p>
                          <p className="text-[9px] text-[var(--text-muted)] font-medium uppercase tracking-wider">{s.label}</p>
                        </div>
                      ))}
                    </div>

                    {/* Description */}
                    <div className="glass-panel rounded-2xl p-4 space-y-2">
                      <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest">About This Class</p>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{selectedClass.description}</p>
                    </div>

                    {/* Reviews row */}
                    <div className="flex items-center gap-2">
                      <div className="flex">{renderStars(selectedClass.rating)}</div>
                      <span className="text-[11px] text-[var(--text-muted)]">{selectedClass.rating.toFixed(1)} · {selectedClass.reviewCount} reviews</span>
                    </div>

                    {/* CTA */}
                    <button
                      onClick={handleGoToSchedule}
                      className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-black text-sm flex items-center justify-center gap-2 transition active:scale-95 shadow-xl shadow-pink-500/30"
                    >
                      Schedule a Class <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })()}

              {/* ── SCHEDULE ── */}
              {zumbaStep === 'schedule' && selectedClass && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                  {/* Back */}
                  <button
                    onClick={() => { soundFx.playTapSound(); setZumbaStep('details'); }}
                    className="min-h-[44px] flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm font-medium transition active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>

                  <div>
                    <h3 className="text-base font-black text-[var(--text-primary)]">Pick a Time Slot</h3>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{selectedClass.title}</p>
                  </div>

                  {/* Loading */}
                  {slotsLoading && (
                    <div className="flex flex-col items-center justify-center py-10 gap-3">
                      <Loader2 className="w-8 h-8 text-pink-400 animate-spin" />
                      <p className="text-sm text-[var(--text-muted)]">Loading available slots…</p>
                    </div>
                  )}

                  {/* Slots */}
                  {!slotsLoading && Object.keys(slotsByDay).length > 0 && (
                    <div className="space-y-4">
                      {Object.entries(slotsByDay).map(([day, slots]) => (
                        <div key={day} className="space-y-2">
                          <p className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest px-1">{day}</p>
                          <div className="grid grid-cols-2 gap-2">
                            {slots.map((slot) => {
                              const isSelected = selectedSlot?.id === slot.id;
                              const isCritical = slot.spotsAvailable <= 2;
                              return (
                                <button
                                  key={slot.id}
                                  onClick={() => { soundFx.playTapSound(); setSelectedSlot(slot); }}
                                  className={`min-h-[64px] rounded-2xl p-3 text-left border transition-all duration-200 active:scale-95 ${
                                    isSelected
                                      ? 'bg-pink-500/20 border-pink-500/50 shadow-lg shadow-pink-500/10'
                                      : 'glass-panel border-[var(--border-subtle)] hover:border-pink-500/30'
                                  }`}
                                >
                                  <p className={`text-sm font-black ${isSelected ? 'text-pink-300' : 'text-[var(--text-primary)]'}`}>{slot.time}</p>
                                  <p className={`text-[10px] font-bold mt-0.5 ${isCritical ? 'text-rose-400' : 'text-[var(--text-muted)]'}`}>
                                    {slot.spotsAvailable === 0 ? 'Full' : `${slot.spotsAvailable} spot${slot.spotsAvailable !== 1 ? 's' : ''} left`}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Empty */}
                  {!slotsLoading && Object.keys(slotsByDay).length === 0 && (
                    <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
                      <CalendarDays className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
                      <p className="text-sm text-[var(--text-muted)]">No slots available at the moment.</p>
                    </div>
                  )}

                  {/* Confirm button */}
                  <button
                    onClick={() => { soundFx.playTapSound(); setZumbaStep('book'); }}
                    disabled={!selectedSlot}
                    className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-sm flex items-center justify-center gap-2 transition active:scale-95 shadow-xl shadow-pink-500/20"
                  >
                    Confirm Booking <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* ── BOOK ── */}
              {zumbaStep === 'book' && selectedClass && selectedSlot && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                  {/* Back */}
                  <button
                    onClick={() => { soundFx.playTapSound(); setZumbaStep('schedule'); }}
                    className="min-h-[44px] flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm font-medium transition active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>

                  <div>
                    <h3 className="text-base font-black text-[var(--text-primary)]">Booking Summary</h3>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Review your booking details below</p>
                  </div>

                  {/* Summary card */}
                  <div className="glass-panel rounded-2xl overflow-hidden border border-pink-500/20">
                    <div className="bg-gradient-to-r from-pink-500/10 to-rose-500/10 p-4 border-b border-[var(--border-subtle)]">
                      <p className="text-[10px] font-black text-pink-400 uppercase tracking-widest">Class Details</p>
                    </div>
                    <div className="p-4 space-y-3">
                      {[
                        { label: 'Class', value: selectedClass.title },
                        { label: 'Instructor', value: selectedClass.instructor },
                        { label: 'Date', value: formatLocalDate(selectedSlot.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) },
                        { label: 'Time', value: selectedSlot.time },
                        { label: 'Duration', value: `${selectedClass.durationMinutes} minutes` },
                        { label: 'Your Name', value: getClientInfo().clientName },
                      ].map((row, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <p className="text-[11px] text-[var(--text-muted)] font-medium">{row.label}</p>
                          <p className="text-[12px] text-[var(--text-primary)] font-bold text-right max-w-[60%]">{row.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Booking error */}
                  {bookingError && (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-rose-400 font-medium">{bookingError}</p>
                    </div>
                  )}

                  {/* Confirm button */}
                  <button
                    onClick={handleConfirmBooking}
                    disabled={isBooking}
                    className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black text-sm flex items-center justify-center gap-2 transition active:scale-95 shadow-xl shadow-pink-500/30"
                  >
                    {isBooking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Confirming…
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Confirm &amp; Book
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* ── CONFIRM ── */}
              {zumbaStep === 'confirm' && confirmedBooking && (
                <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 text-center py-4">
                  {/* Animated checkmark */}
                  <div className="relative w-24 h-24 mx-auto">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-pink-500/20 to-rose-500/20 border-2 border-pink-500/40 flex items-center justify-center animate-pulse">
                      <CheckCircle2 className="w-12 h-12 text-pink-400" />
                    </div>
                    <div className="absolute -inset-2 rounded-full border border-pink-500/20 animate-ping" style={{ animationDuration: '2s' }} />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-[var(--text-primary)]">Booking Confirmed</h3>
                    <p className="text-xs text-[var(--text-secondary)]">Your spot is locked in — see you on the studio floor.</p>
                  </div>

                  {/* Confirmation code */}
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pink-500/15 border border-pink-500/35 mx-auto">
                    <Zap className="w-3.5 h-3.5 text-pink-500 dark:text-pink-400" />
                    <span className="text-sm font-black font-mono text-pink-600 dark:text-pink-300 tracking-widest">{confirmedBooking.confirmationCode}</span>
                  </div>

                  {/* Details */}
                  <div className="glass-panel rounded-2xl p-4 text-left space-y-3 mx-auto max-w-sm">
                    {[
                      { label: 'Class', value: confirmedBooking.className },
                      { label: 'Instructor', value: confirmedBooking.instructorName },
                      { label: 'Date', value: formatLocalDate(confirmedBooking.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) },
                      { label: 'Time', value: confirmedBooking.time },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <p className="text-[11px] text-[var(--text-muted)]">{row.label}</p>
                        <p className="text-[12px] text-[var(--text-primary)] font-bold">{row.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-col gap-3 max-w-sm mx-auto w-full">
                    <button
                      onClick={() => {
                        soundFx.playSuccessChime?.() ?? soundFx.playCheerSound();
                        if (onCompleteSession) {
                          onCompleteSession({
                            type: 'flow',
                            title: `Zumba: ${confirmedBooking.className}`,
                            duration: selectedClass?.durationMinutes || 30,
                          });
                        }
                        setZumbaStep('discover');
                        setSelectedClass(null);
                        setSelectedSlot(null);
                        setConfirmedBooking(null);
                      }}
                      className="min-h-[48px] rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-black text-sm flex items-center justify-center gap-2 transition active:scale-95 shadow-xl shadow-pink-500/30"
                    >
                      <Trophy className="w-4 h-4" /> Add to Workout
                    </button>
                    <button
                      onClick={handleLoadMyBookings}
                      className="min-h-[44px] rounded-2xl glass-panel border border-[var(--border-subtle)] hover:border-pink-500/30 text-[var(--text-secondary)] hover:text-pink-400 font-bold text-sm flex items-center justify-center gap-2 transition active:scale-95"
                    >
                      <BookOpen className="w-4 h-4" /> View My Bookings
                    </button>
                  </div>
                </div>
              )}

              {/* ── MY BOOKINGS ── */}
              {zumbaStep === 'myBookings' && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
                  {/* Back */}
                  <button
                    onClick={() => { soundFx.playTapSound(); setZumbaStep('discover'); }}
                    className="min-h-[44px] flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm font-medium transition active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to Classes
                  </button>

                  <div>
                    <h3 className="text-base font-black text-[var(--text-primary)]">My Bookings</h3>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Your upcoming and past Zumba sessions</p>
                  </div>

                  {/* Loading */}
                  {myBookingsLoading && (
                    <div className="flex flex-col items-center py-10 gap-3">
                      <Loader2 className="w-8 h-8 text-pink-400 animate-spin" />
                      <p className="text-sm text-[var(--text-muted)]">Loading your bookings…</p>
                    </div>
                  )}

                  {/* Empty */}
                  {!myBookingsLoading && myBookings.length === 0 && (
                    <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
                      <CalendarDays className="w-10 h-10 text-pink-400/30 mx-auto" />
                      <p className="text-sm font-medium text-[var(--text-muted)]">No bookings yet.</p>
                      <button
                        onClick={() => { soundFx.playTapSound(); setZumbaStep('discover'); }}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-pink-500/20 text-pink-400 text-sm font-bold mx-auto flex items-center gap-2 hover:bg-pink-500/30 transition active:scale-95"
                      >
                        Browse Classes
                      </button>
                    </div>
                  )}

                  {/* Booking list */}
                  {!myBookingsLoading && myBookings.length > 0 && (
                    <div className="space-y-3">
                      {[...myBookings].sort((a, b) => a.date.localeCompare(b.date)).map((booking) => (
                        <div
                          key={booking.id}
                          className={`glass-panel rounded-2xl p-4 border transition-all ${
                            booking.status === 'cancelled'
                              ? 'border-[var(--border-subtle)] opacity-60'
                              : 'border-pink-500/20 hover:border-pink-500/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1 flex-1 min-w-0">
                              <p className="text-sm font-black text-[var(--text-primary)] leading-tight truncate">{booking.className}</p>
                              <p className="text-[11px] text-[var(--text-muted)]">{formatLocalDate(booking.date, { weekday: 'short', month: 'short', day: 'numeric' })} · {booking.time}</p>
                              <p className="text-[11px] text-[var(--text-secondary)]">by {booking.instructorName}</p>
                              <div className="flex items-center gap-2 mt-2">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
                                  <Zap className="w-2.5 h-2.5" />
                                  {booking.confirmationCode}
                                </span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  booking.status === 'confirmed'
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                    : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                                }`}>
                                  {booking.status === 'confirmed' ? '✓ Confirmed' : '✕ Cancelled'}
                                </span>
                              </div>
                            </div>
                            {booking.status === 'confirmed' && (
                              <button
                                onClick={() => handleCancelBooking(booking.id)}
                                className="min-h-[36px] shrink-0 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-bold border border-rose-500/20 flex items-center gap-1 transition active:scale-95"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
};
