import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { api } from '../services/api';
import type { ZumbaVideo } from '../services/api';
import { ZumbaVideoLibrary, ZumbaVideoPlayer } from './ZumbaVideoLibrary';
import type { YouTubePlayer, YouTubePlayerOptions } from './ZumbaVideoLibrary';

const video: ZumbaVideo = {
  id: 'video-1',
  title: 'Dance fitness follow-along',
  description: 'A workout video.',
  thumbnailUrl: 'https://i.ytimg.com/vi/video-1/hqdefault.jpg',
  durationSeconds: 1200,
  category: 'Dance Fitness',
  difficulty: null,
  channelTitle: 'Verified creator',
  videoUrl: 'https://www.youtube.com/watch?v=video-1',
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete window.YT;
});

describe('ZumbaVideoLibrary', () => {
  it('shows the real empty state when no video sources are configured', async () => {
    vi.spyOn(api, 'getZumbaVideos').mockResolvedValue([]);
    render(<ZumbaVideoLibrary />);
    expect(await screen.findByText(/No videos are available right now/)).toBeTruthy();
  });

  it('lists provider metadata and opens the selected real video in the player', async () => {
    vi.spyOn(api, 'getZumbaVideos').mockResolvedValue([video]);
    render(<ZumbaVideoLibrary />);
    fireEvent.click(await screen.findByRole('button', { name: /Dance fitness follow-along/ }));

    expect(await screen.findByRole('heading', { name: video.title })).toBeTruthy();
    expect(screen.getByText(/20:00 · Dance Fitness · Difficulty not specified · Verified creator/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Loading video player');
  });

  it('connects play, pause, seeking, and volume controls to the embedded player API', async () => {
    const playerEvents: { current: YouTubePlayerOptions['events'] | null } = { current: null };
    const player = {
      playVideo: vi.fn(),
      pauseVideo: vi.fn(),
      seekTo: vi.fn(),
      setVolume: vi.fn(),
      mute: vi.fn(),
      unMute: vi.fn(),
      getCurrentTime: vi.fn(() => 0),
      getDuration: vi.fn(() => 1200),
      destroy: vi.fn(),
    };
    window.YT = {
      Player: class MockPlayer implements YouTubePlayer {
        constructor(_element: HTMLElement, options: YouTubePlayerOptions) {
          playerEvents.current = options.events;
          queueMicrotask(options.events.onReady);
        }
        playVideo = player.playVideo;
        pauseVideo = player.pauseVideo;
        seekTo = player.seekTo;
        setVolume = player.setVolume;
        mute = player.mute;
        unMute = player.unMute;
        getCurrentTime = player.getCurrentTime;
        getDuration = player.getDuration;
        destroy = player.destroy;
      },
    };

    render(<ZumbaVideoPlayer video={video} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Play video' }));
    expect(player.playVideo).toHaveBeenCalledOnce();
    playerEvents.current?.onStateChange({ data: 1 });
    fireEvent.click(await screen.findByRole('button', { name: 'Pause video' }));
    expect(player.pauseVideo).toHaveBeenCalledOnce();
    fireEvent.change(screen.getByRole('slider', { name: 'Video progress' }), { target: { value: '45' } });
    expect(player.seekTo).toHaveBeenCalledWith(45, true);
    fireEvent.change(screen.getByRole('slider', { name: 'Video volume' }), { target: { value: '40' } });
    expect(player.setVolume).toHaveBeenCalledWith(40);
  });

  it('shows an explicit host error, retry, and open-on-YouTube option', async () => {
    window.YT = {
      Player: class MockPlayer implements YouTubePlayer {
        constructor(_element: HTMLElement, options: YouTubePlayerOptions) {
          queueMicrotask(() => options.events.onError({ data: 150 }));
        }
        playVideo = vi.fn();
        pauseVideo = vi.fn();
        seekTo = vi.fn();
        setVolume = vi.fn();
        mute = vi.fn();
        unMute = vi.fn();
        getCurrentTime = vi.fn(() => 0);
        getDuration = vi.fn(() => 0);
        destroy = vi.fn();
      },
    };
    render(<ZumbaVideoPlayer video={video} />);
    expect(await screen.findByText(/video owner does not allow playback here/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open on YouTube' }).getAttribute('href')).toBe(video.videoUrl);
  });
});
