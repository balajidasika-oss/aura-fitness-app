import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { OmniBarModal } from './components/OmniBarModal';
import { TodayCockpit } from './components/TodayCockpit';
import { PillarExecution } from './components/PillarExecution';
import { PillarWorkout } from './components/PillarWorkout';
import { PillarFinance } from './components/PillarFinance';
import { PillarBiomarkers } from './components/PillarBiomarkers';
import { NutritionTracker } from './components/NutritionTracker';
import { ZumbaVideoLibrary } from './components/ZumbaVideoLibrary';
import { YogaPoseCoach } from './components/YogaPoseCoach';
import { CoachConnections } from './components/CoachConnections';
import { api } from './services/api';
import { getErrorMessage } from './utils/errors';
import { AuthScreen } from './components/AuthScreen';
import { clearSession, getSession, saveSession } from './services/session';
import type { UserSession } from './services/session';
import type { AuthResponse } from './services/api';
import type {
  Task,
  DopamineWalletState,
  WorkoutStateResponse,
  DailyNutritionResponse,
  FinancialCockpitResponse,
  BiologicalStateResponse,
} from './types';

export function App() {
  const [session, setSession] = useState<UserSession | null>(() => getSession());
  const [activeTab, setActiveTab] = useState<
    'today' | 'execution' | 'workout' | 'nutrition' | 'finance' | 'biomarkers' | 'zumba' | 'yoga' | 'connections'
  >('today');
  const [isOmniBarOpen, setIsOmniBarOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Global Telemetry State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [wallet, setWallet] = useState<DopamineWalletState | null>(null);
  const [workoutState, setWorkoutState] = useState<WorkoutStateResponse | null>(null);
  const [nutrition, setNutrition] = useState<DailyNutritionResponse | null>(null);
  const [finance, setFinance] = useState<FinancialCockpitResponse | null>(null);
  const [bioState, setBioState] = useState<BiologicalStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load all 5 Pillar data
  const refreshAllTelemetry = async () => {
    try {
      const [
        tasksData,
        walletData,
        workoutData,
        nutritionData,
        financeData,
        bioData,
      ] = await Promise.all([
        api.getTasks(),
        api.getDopamineWallet(),
        api.getWorkoutState(),
        api.getDailyNutrition(),
        api.getFinancialCockpit(),
        api.getBiologicalState(),
      ]);

      setLoadError(null);
      setTasks(tasksData);
      setWallet(walletData);
      setWorkoutState(workoutData);
      setNutrition(nutritionData);
      setFinance(financeData);
      setBioState(bioData);
    } catch (err) {
      console.error('Error synchronizing telemetry:', err);
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!session) return undefined;
    const timeout = window.setTimeout(() => {
      void refreshAllTelemetry();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [session]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      setSession(null);
      setLoading(false);
    };
    window.addEventListener('lifesync:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('lifesync:unauthorized', handleUnauthorized);
  }, []);

  const handleAuthenticated = (result: AuthResponse) => {
    const newSession = { token: result.token, user: result.user };
    saveSession(newSession);
    setSession(newSession);
    setLoading(true);
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setLoading(false);
  };

  // Global Raycast Shortcut (⌘K / Ctrl+K)
  useEffect(() => {
    if (!session) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOmniBarOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [session]);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 selection:bg-cyan-500 selection:text-black font-sans relative pb-16">
      {/* Background Cybernetic Ambient Glows */}
      <div className="fixed inset-0 cyber-grid opacity-20 pointer-events-none" />
      <div className="fixed top-0 left-1/4 h-96 w-96 rounded-full bg-cyan-500/5 blur-3xl pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 h-96 w-96 rounded-full bg-indigo-500/5 blur-3xl pointer-events-none" />

      {session ? (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            user={session.user}
            wallet={wallet}
            onOpenOmniBar={() => setIsOmniBarOpen(true)}
            soundEnabled={soundEnabled}
            setSoundEnabled={setSoundEnabled}
            onLogout={handleLogout}
          />

          <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
            {activeTab === 'connections' ? <CoachConnections user={session.user} />
              : activeTab === 'nutrition' ? <NutritionTracker />
              : activeTab === 'zumba' ? <ZumbaVideoLibrary />
                : activeTab === 'yoga' ? <YogaPoseCoach />
                  : loading ? (
          <div className="flex h-96 items-center justify-center">
            <div className="text-center space-y-3">
              <div className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 animate-spin">
                <div className="h-10 w-10 rounded-full bg-[#07090e]" />
              </div>
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">
                Synchronizing LifeSync OS Telemetry...
              </p>
            </div>
          </div>
        ) : loadError ? (
          <div role="alert" className="mx-auto mt-16 max-w-xl rounded-2xl border border-rose-500/30 bg-rose-950/30 p-6 text-center">
            <h1 className="text-lg font-bold text-white">Unable to load LifeSync data</h1>
            <p className="mt-2 text-sm text-rose-200">{loadError}</p>
            <button
              onClick={() => {
                setLoading(true);
                void refreshAllTelemetry();
              }}
              className="mt-4 rounded-xl bg-rose-500/20 px-4 py-2 text-sm font-semibold text-rose-100 hover:bg-rose-500/30"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'today' && (
              <TodayCockpit
                wallet={wallet}
                tasks={tasks}
                nutrition={nutrition}
                onNavigateTab={setActiveTab}
                onRefresh={refreshAllTelemetry}
                soundEnabled={soundEnabled}
              />
            )}

            {activeTab === 'execution' && (
              <PillarExecution
                tasks={tasks}
                wallet={wallet}
                onRefresh={refreshAllTelemetry}
                soundEnabled={soundEnabled}
              />
            )}

            {activeTab === 'workout' && (
              <PillarWorkout
                workout={workoutState}
                onRefresh={refreshAllTelemetry}
                soundEnabled={soundEnabled}
              />
            )}

            {activeTab === 'finance' && (
              <PillarFinance
                finance={finance}
                onRefresh={refreshAllTelemetry}
                soundEnabled={soundEnabled}
              />
            )}

            {activeTab === 'biomarkers' && (
              <PillarBiomarkers
                logs={[]}
                bioState={bioState}
                onRefresh={refreshAllTelemetry}
                soundEnabled={soundEnabled}
              />
            )}
          </>
        )}
          </main>

          <OmniBarModal
            isOpen={isOmniBarOpen}
            onClose={() => setIsOmniBarOpen(false)}
            onRefresh={refreshAllTelemetry}
            soundEnabled={soundEnabled}
          />
        </>
      ) : <AuthScreen onAuthenticated={handleAuthenticated} />}
    </div>
  );
}

export default App;
