import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Header } from './components/Header';
import { LandingShowcase } from './features/landing/LandingShowcase';
import { ClientDashboardLayout } from './features/client/ClientDashboardLayout';
import { CoachDashboard } from './features/coach/CoachDashboard';
import { IClientUser, IUser } from './types';
import { fetchClients, fetchClientDetail } from './services/api';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { LegalCenterModal } from './components/LegalCenterModal';
import { PrivacyDataSettingsModal } from './components/PrivacyDataSettingsModal';
import { AmbientMotionCanvas } from './components/AmbientMotionCanvas';
import { soundFx } from './utils/audio';

const MainAppContent: React.FC = () => {
  const { currentUser, isAuthenticated, activeRole, logout } = useAuth();
  const [clients, setClients] = useState<IClientUser[]>([]);
  const [isLoadingClients, setIsLoadingClients] = useState<boolean>(true);
  const [liveClientProfile, setLiveClientProfile] = useState<IClientUser | null>(null);

  // Mobile & Compliance Modals
  const [showPWAInstall, setShowPWAInstall] = useState<boolean>(false);
  const [showLegalModal, setShowLegalModal] = useState<boolean>(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);

  const loadRoster = useCallback(async () => {
    try {
      setIsLoadingClients(true);
      const coachId = currentUser?.role === 'coach' ? currentUser._id : undefined;
      const data = await fetchClients(coachId);
      setClients(data);
    } catch (err) {
      console.error('Failed to load clients', err);
    } finally {
      setIsLoadingClients(false);
    }
  }, [currentUser?._id, currentUser?.role]);

  const loadActiveClientProfile = useCallback(async () => {
    if (!currentUser?._id || currentUser.role !== 'client') return;
    try {
      const detail = await fetchClientDetail(currentUser._id);
      const clientDetail = detail as IClientUser & { coach?: IUser };
      setLiveClientProfile({
        _id: clientDetail._id,
        name: clientDetail.name,
        email: clientDetail.email,
        role: 'client',
        avatarUrl: clientDetail.avatarUrl,
        phone: clientDetail.phone,
        coachId: clientDetail.coachId,
        coachCode: clientDetail.coach?.coachCode || currentUser.coachCode,
        coachName: clientDetail.coach?.name || clientDetail.coachName || currentUser.coachName,
        fitnessGoal: clientDetail.fitnessGoal || currentUser.fitnessGoal || 'General Fitness & Conditioning',
        compliance: clientDetail.compliance,
        streak: clientDetail.compliance?.streak ?? clientDetail.streak ?? currentUser.streak ?? 0,
        latestLogDate: detail.logs?.[0]?.date || null,
        totalLogsSubmitted: detail.logs?.length || 0,
      });
    } catch (err) {
      console.error('Failed to sync live athlete profile:', err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      if (currentUser.role === 'coach') {
        loadRoster();
      } else {
        loadActiveClientProfile();
      }

      if (currentUser.role === 'client' && 'Notification' in window) {
        if (Notification.permission === 'default') {
          Notification.requestPermission().catch(() => {});
        }

        const reminderTimer = setTimeout(() => {
          if (Notification.permission === 'granted') {
            new Notification('Aura Fitness Reminder', {
              body: "Keep your momentum alive — log today's training & nutrition check-in.",
              icon: '/icon-192.png',
            });
            soundFx.playCheerSound();
          }
        }, 120000);

        return () => clearTimeout(reminderTimer);
      }
    } else {
      setLiveClientProfile(null);
    }
  }, [isAuthenticated, currentUser?._id, currentUser?.role, loadRoster, loadActiveClientProfile]);

  const activeClient: IClientUser | null =
    currentUser && currentUser.role === 'client'
      ? liveClientProfile || {
          _id: currentUser._id,
          name: currentUser.name,
          email: currentUser.email,
          role: 'client',
          avatarUrl: currentUser.avatarUrl,
          coachId: currentUser.coachId,
          coachName: currentUser.coachName,
          fitnessGoal: currentUser.fitnessGoal || 'General Fitness & Conditioning',
          compliance: {
            score: 0,
            tier: 'yellow',
            streak: currentUser.streak || 0,
            weeklyHistory: [],
            loggedDaysCount: 0,
            totalKmRan: 0,
            averageKmPerRun: 0,
          },
          streak: currentUser.streak || 0,
          latestLogDate: null,
          totalLogsSubmitted: 0,
        }
      : null;

  if (!isAuthenticated || !currentUser) {
    return <LandingShowcase />;
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[var(--bg-void)] text-[var(--text-primary)] flex flex-col font-sans selection:bg-emerald-500/25 selection:text-[var(--text-primary)]">
      <AmbientMotionCanvas />

      <Header
        onOpenPWAInstall={() => setShowPWAInstall(true)}
        onOpenLegal={() => setShowLegalModal(true)}
        onOpenPrivacy={() => setShowPrivacyModal(true)}
      />

      <main className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-6 animate-fade-in-up">
        {activeRole === 'client' && activeClient && (
          <ClientDashboardLayout client={activeClient} onLogSaved={loadActiveClientProfile} />
        )}

        {activeRole === 'coach' && (
          <CoachDashboard
            coachUser={currentUser}
            clients={clients}
            isLoading={isLoadingClients}
            onRefresh={loadRoster}
          />
        )}
      </main>

      <PWAInstallPrompt isOpen={showPWAInstall} onClose={() => setShowPWAInstall(false)} />

      <LegalCenterModal
        isOpen={showLegalModal}
        onClose={() => setShowLegalModal(false)}
        initialTab="parq"
      />

      <PrivacyDataSettingsModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        user={currentUser}
        onAccountDeleted={logout}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
