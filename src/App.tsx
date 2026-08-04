import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { OmniBarModal } from './components/OmniBarModal';
import { TodayCockpit } from './components/TodayCockpit';
import { PillarExecution } from './components/PillarExecution';
import { PillarWorkout } from './components/PillarWorkout';
import { PillarNutrition } from './components/PillarNutrition';
import { PillarFinance } from './components/PillarFinance';
import { PillarBiomarkers } from './components/PillarBiomarkers';
import { api } from './services/api';
import type {
  Task,
  DopamineWalletState,
  WorkoutStateResponse,
  DailyNutritionResponse,
  FinancialCockpitResponse,
  BiologicalStateResponse,
} from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<
    'today' | 'execution' | 'workout' | 'nutrition' | 'finance' | 'biomarkers'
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

      setTasks(tasksData);
      setWallet(walletData);
      setWorkoutState(workoutData);
      setNutrition(nutritionData);
      setFinance(financeData);
      setBioState(bioData);
    } catch (err) {
      console.error('Error synchronizing telemetry:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAllTelemetry();
  }, []);

  // Global Raycast Shortcut (⌘K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOmniBarOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 selection:bg-cyan-500 selection:text-black font-sans relative pb-16">
      {/* Background Cybernetic Ambient Glows */}
      <div className="fixed inset-0 cyber-grid opacity-20 pointer-events-none" />
      <div className="fixed top-0 left-1/4 h-96 w-96 rounded-full bg-cyan-500/5 blur-3xl pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 h-96 w-96 rounded-full bg-indigo-500/5 blur-3xl pointer-events-none" />

      {/* Floating Glass Navigation Pill */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        wallet={wallet}
        onOpenOmniBar={() => setIsOmniBarOpen(true)}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
      />

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        {loading ? (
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

            {activeTab === 'nutrition' && (
              <PillarNutrition
                nutrition={nutrition}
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

      {/* Raycast-style OmniBar Command Palette Modal */}
      <OmniBarModal
        isOpen={isOmniBarOpen}
        onClose={() => setIsOmniBarOpen(false)}
        onRefresh={refreshAllTelemetry}
        soundEnabled={soundEnabled}
      />
    </div>
  );
}

export default App;

