import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { InstallAppButton } from './InstallAppButton';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mockDisplayMode(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockReturnValue({ matches }),
  });
}

function makeInstallEvent(
  outcome: 'accepted' | 'dismissed',
  prompt = vi.fn().mockResolvedValue(undefined),
) {
  return Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome, platform: 'web' }),
  });
}

describe('InstallAppButton', () => {
  it.each(['standalone', 'fullscreen', 'minimal-ui'])('hides install UI in %s display mode', (mode) => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn((query: string) => ({ matches: query === `(display-mode: ${mode})` })),
    });
    render(<InstallAppButton />);
    expect(screen.queryByRole('button', { name: 'Install LifeSync' })).toBeNull();
    expect(screen.queryByText(/Add to Home Screen|Install app/)).toBeNull();
  });

  it('hides install UI after the appinstalled event and ignores later prompt events', () => {
    mockDisplayMode(false);
    const { unmount } = render(<InstallAppButton />);
    window.dispatchEvent(new Event('appinstalled'));
    const promptEvent = makeInstallEvent('accepted');
    window.dispatchEvent(promptEvent);
    expect(promptEvent.defaultPrevented).toBe(false);
    expect(screen.queryByRole('button', { name: 'Install LifeSync' })).toBeNull();

    const removeListener = vi.spyOn(window, 'removeEventListener');
    unmount();
    expect(removeListener).toHaveBeenCalledWith('appinstalled', expect.any(Function));
  });

  it('synchronizes installation from another browser tab', () => {
    mockDisplayMode(false);
    const channels: Array<{ onmessage: ((event: MessageEvent<unknown>) => void) | null }> = [];
    class TestBroadcastChannel {
      onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
      constructor() {
        channels.push(this);
      }
      postMessage() {}
      close() {}
    }
    vi.stubGlobal('BroadcastChannel', TestBroadcastChannel);
    render(<InstallAppButton />);
    const channel = channels[0];
    if (!channel) throw new Error('Install broadcast channel was not initialized.');
    channel.onmessage?.(new MessageEvent('message', { data: { type: 'installed' } }));
    const promptEvent = makeInstallEvent('accepted');
    window.dispatchEvent(promptEvent);
    expect(promptEvent.defaultPrevented).toBe(false);
    expect(screen.queryByRole('button', { name: 'Install LifeSync' })).toBeNull();
  });

  it('uses the browser install prompt and stops offering it after acceptance', async () => {
    mockDisplayMode(false);
    render(<InstallAppButton />);
    const prompt = vi.fn().mockResolvedValue(undefined);
    window.dispatchEvent(makeInstallEvent('accepted', prompt));

    fireEvent.click(await screen.findByRole('button', { name: 'Install LifeSync' }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(await screen.findByText(/Installation accepted/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Install LifeSync' })).toBeNull();
  });

  it('shows useful iOS install guidance but no generic unsupported-browser prompt', () => {
    mockDisplayMode(false);
    Object.defineProperty(window.navigator, 'userAgent', { configurable: true, value: 'iPhone' });
    render(<InstallAppButton />);
    expect(screen.getByText(/Share, then Add to Home Screen/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Install LifeSync' })).toBeNull();
  });

  it('surfaces a failed install attempt without restoring the consumed prompt event', async () => {
    mockDisplayMode(false);
    Object.defineProperty(window.navigator, 'userAgent', { configurable: true, value: 'Desktop' });
    render(<InstallAppButton />);
    const prompt = vi.fn().mockRejectedValue(new Error('install failed'));
    window.dispatchEvent(makeInstallEvent('dismissed', prompt));
    fireEvent.click(await screen.findByRole('button', { name: 'Install LifeSync' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Install LifeSync' })).toBeNull();
  });
});
