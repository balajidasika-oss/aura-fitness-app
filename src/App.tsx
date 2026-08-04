import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { OmniBarModal } from './components/OmniBarModal';
import { PillarExecution } from './components/PillarExecution';
import { PillarWorkout } from './components/PillarWorkout';
import { PillarNutrition } from './components/PillarNutrition';
import { PillarFinance } from './components/PillarFinance';
import { PillarBiomarkers } from './components/PillarBiomarkers';
import { api } from './services/api';
import type {
  Task,
  DopamineWalletState,
  Workout,
  DailyNutritionResponse,
  FinanceOverview,
  BiomarkerTelemetry,
} from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('execution');
  const [isOmniBarOpen, setIsOmniBarOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Global Telemetry State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [wallet, setWallet] = useState<DopamineWalletState | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [nutrition, setNutrition] = useState<DailyNutritionResponse | null>(null);
  const [finance, setFinance] = useState<FinanceOverview | null>(null);
  const [biomarkers, setBiomarkers] = useState<BiomarkerTelemetry | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Load all 5 Pillar data
  const refreshAllTelemetry = async () => {
    try {
      const [
        tasksData,
        walletData,
        workoutsData,
        nutritionData,
        financeData,
        biomarkersData,
      ] = await Promise.all([
        api.getTasks(),
        api.getWallet(),
        api.getWorkouts(),
        api.getDailyNutrition(),
        api.getFinanceOverview(),
        api.getBiomarkers(),
      ]);

      setTasks(tasksData);
      setWallet(walletData);
      setWorkouts(workoutsData);
      setNutrition(nutritionData);
      setFinance(financeData);
      setBiomarkers(biomarkersData);
    } catch (err) {
      console.error('Error synchronizing telemetry:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAllTelemetry();
  }, []);

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 selection:bg-cyan-500 selection:text-black font-sans relative">
      {/* Background Cybernetic Grid & Glows */}
      <div className="fixed inset-0 cyber-grid opacity-30 pointer-events-none" />
      <div className="fixed top-0 left-1/4 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none animate-pulse-slow" />
      <div className="fixed bottom-0 right-1/4 h-96 w-96 rounded-full bg-purple-500/10 blur-3xl pointer-events-none animate-pulse-slow" />

      {/* Top Navbar with live telemetry */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        wallet={wallet}
        biomarkers={biomarkers}
        onOpenOmniBar={() => setIsOmniBarOpen(true)}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
      />

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {loading ? (
          <div className="flex h-96 items-center justify-center">
            <div className="text-center space-y-3">
              <div className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 animate-spin">
                <div className="h-10 w-10 rounded-full bg-[#060913]" />
              </div>
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">
                Synchronizing Distributed Telemetry Hub...
              </p>
            </div>
          </div>
        ) : (
          <>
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
                workouts={workouts}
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
                onOpenOmniBar={() => setIsOmniBarOpen(true)}
              />
            )}

            {activeTab === 'biomarkers' && (
              <PillarBiomarkers
                biomarkers={biomarkers}
                onRefresh={refreshAllTelemetry}
                soundEnabled={soundEnabled}
              />
            )}
          </>
        )}
      </main>

      {/* Omni-Bar CLI Modal */}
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
