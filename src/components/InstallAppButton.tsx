import { useEffect, useRef, useState } from 'react';
import { getInstallInstruction, getInstallPlatform, isRunningInstalledApp } from '../utils/pwa';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const installedModes = ['standalone', 'fullscreen', 'minimal-ui'] as const;
const installChannelName = 'lifesync-pwa-install';

function detectInstalledMode(): boolean {
  const displayModes = installedModes.map((mode) => window.matchMedia?.(`(display-mode: ${mode})`).matches ?? false);
  return isRunningInstalledApp(
    navigator as Navigator & { standalone?: boolean },
    displayModes,
  );
}

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  const [installed, setInstalled] = useState(detectInstalledMode);
  const [installAccepted, setInstallAccepted] = useState(false);
  const installedRef = useRef(installed);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const platform = getInstallPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
  const instruction = getInstallInstruction(platform);

  useEffect(() => {
    const synchronizeInstalledState = () => {
      if (detectInstalledMode()) {
        installedRef.current = true;
        setInstalled(true);
        setInstallPrompt(null);
      }
    };
    const onBeforeInstallPrompt = (event: Event) => {
      if (installedRef.current) return;
      event.preventDefault();
      setInstallAccepted(false);
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      installedRef.current = true;
      setInstalled(true);
      setInstallAccepted(false);
      setInstallPrompt(null);
      channelRef.current?.postMessage({ type: 'installed' });
    };
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(installChannelName);
    channelRef.current = channel;
    if (channel) {
      channel.onmessage = (event: MessageEvent<unknown>) => {
        if (event.data && typeof event.data === 'object' && 'type' in event.data && event.data.type === 'installed') {
          installedRef.current = true;
          setInstalled(true);
          setInstallPrompt(null);
          setInstallAccepted(false);
        }
      };
    }
    const modeQueries = installedModes.map((mode) => window.matchMedia?.(`(display-mode: ${mode})`)).filter(
      (query): query is MediaQueryList => query !== undefined,
    );
    modeQueries.forEach((query) => query.addEventListener?.('change', synchronizeInstalledState));
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('pageshow', synchronizeInstalledState);
    document.addEventListener('visibilitychange', synchronizeInstalledState);
    return () => {
      modeQueries.forEach((query) => query.removeEventListener?.('change', synchronizeInstalledState));
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('pageshow', synchronizeInstalledState);
      document.removeEventListener('visibilitychange', synchronizeInstalledState);
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  async function install() {
    if (!installPrompt) return;
    const promptEvent = installPrompt;
    setInstallError(null);
    setInstallPrompt(null);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallAccepted(true);
      } else {
        setInstallError('Installation was dismissed. You can install later from your browser menu.');
      }
    } catch {
      setInstallError('Installation could not start. Try again when your browser offers it.');
    }
  }

  if (installed) return null;
  if (installAccepted) {
    return <span className="text-xs text-emerald-300" role="status">Installation accepted. Open LifeSync from your apps or home screen.</span>;
  }
  if (installPrompt) {
    return (
      <div className="flex flex-col items-start gap-1">
        <button onClick={() => void install()} className="rounded-lg bg-cyan-500/20 px-3 py-2 text-xs font-semibold text-cyan-100">Install LifeSync</button>
        {installError && <span role="alert" className="max-w-48 text-xs text-rose-300">{installError}</span>}
      </div>
    );
  }
  if (instruction) return <span className="max-w-52 text-xs text-slate-400">{instruction}</span>;
  if (installError) return <span role="alert" className="max-w-48 text-xs text-rose-300">{installError}</span>;
  return null;
}
