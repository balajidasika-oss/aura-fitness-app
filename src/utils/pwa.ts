export interface InstalledAppEnvironment {
  standalone?: boolean;
}

export type InstallPlatform = 'ios' | 'android' | 'other';

export function isRunningInstalledApp(
  environment: InstalledAppEnvironment,
  displayModes: readonly boolean[],
): boolean {
  return environment.standalone === true || displayModes.some(Boolean);
}

export function getInstallPlatform(userAgent: string, platform: string, maxTouchPoints: number): InstallPlatform {
  const isIOS = /iPad|iPhone|iPod/i.test(userAgent)
    || (platform === 'MacIntel' && maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'other';
}

export function getInstallInstruction(platform: InstallPlatform): string | null {
  if (platform === 'ios') return 'To install, tap Share, then Add to Home Screen.';
  if (platform === 'android') return 'To install, open your browser menu and choose Install app or Add to Home screen.';
  return null;
}
