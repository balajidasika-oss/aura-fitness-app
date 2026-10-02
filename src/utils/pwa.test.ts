import { describe, expect, it } from 'vitest';
import { getInstallInstruction, getInstallPlatform, isRunningInstalledApp } from './pwa';

describe('PWA install environment detection', () => {
  it('recognizes browser display modes and iOS standalone mode', () => {
    expect(isRunningInstalledApp({}, [true, false, false])).toBe(true);
    expect(isRunningInstalledApp({}, [false, true, false])).toBe(true);
    expect(isRunningInstalledApp({}, [false, false, true])).toBe(true);
    expect(isRunningInstalledApp({ standalone: true }, [false, false, false])).toBe(true);
    expect(isRunningInstalledApp({ standalone: false }, [false, false, false])).toBe(false);
  });

  it('identifies supported platform-specific browser-menu guidance', () => {
    expect(getInstallPlatform('Mozilla iPhone', 'iPhone', 5)).toBe('ios');
    expect(getInstallPlatform('Mozilla', 'MacIntel', 2)).toBe('ios');
    expect(getInstallPlatform('Mozilla Android', 'Linux armv8', 5)).toBe('android');
    expect(getInstallPlatform('Mozilla Desktop', 'Win32', 0)).toBe('other');
    expect(getInstallInstruction('ios')).toContain('Share');
    expect(getInstallInstruction('android')).toContain('browser menu');
    expect(getInstallInstruction('other')).toBeNull();
  });
});
