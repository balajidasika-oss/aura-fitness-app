import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import type { ZumbaVideo } from '../services/api';
import { getErrorMessage } from '../utils/errors';

export interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}

export interface YouTubePlayerOptions {
  videoId: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: () => void;
    onStateChange: (event: { data: number }) => void;
    onError: (event: { data: number }) => void;
  };
}

export interface YouTubeApi {
  Player: new (
    element: HTMLElement,
    options: YouTubePlayerOptions,
  ) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;
  youtubeApiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error('The YouTube player API did not initialize.'));
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => reject(new Error('The video player could not be loaded. Check your network connection.'));
    document.head.append(script);
  }).catch((error: unknown) => {
    youtubeApiPromise = null;
    throw error;
  });
  return youtubeApiPromise;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function playerErrorMessage(code: number): string {
  if (code === 2) return 'This video has an invalid identifier and cannot be played.';
  if (code === 5) return 'This video format is not supported by the player.';
  if (code === 100) return 'This video is unavailable or was removed by its owner.';
  if (code === 101 || code === 150) return 'The video owner does not allow playback here.';
  if (code === 153) return 'The video host rejected this embed request. Open the video on YouTube or try again later.';
  return 'The video could not be played. It may be unavailable in your region.';
}

interface VideoPlayerProps {
  video: ZumbaVideo;
}

export function ZumbaVideoPlayer({ video }: VideoPlayerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const volumeRef = useRef(80);
  const [status, setStatus] = useState<'loading' | 'ready' | 'playing' | 'paused' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState(video.durationSeconds);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(80);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const mount = mountRef.current;
    if (!mount) return;
    mount.replaceChildren();
    let player: YouTubePlayer | null = null;
    let progressTimer: number | null = null;

    void loadYouTubeApi().then((youtube) => {
      if (!active || !mountRef.current) return;
      player = new youtube.Player(mountRef.current, {
        videoId: video.id,
        playerVars: {
          autoplay: 0,
          controls: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (!active || !player) return;
            playerRef.current = player;
            const iframe = mountRef.current?.querySelector('iframe');
            if (iframe) {
              iframe.style.width = '100%';
              iframe.style.height = '100%';
            }
            setDuration(player.getDuration() || video.durationSeconds);
            player.setVolume(volumeRef.current);
            setStatus('ready');
          },
          onStateChange: ({ data }) => {
            if (!active || !player) return;
            if (data === 1) {
              setStatus('playing');
              if (progressTimer === null) {
                progressTimer = window.setInterval(() => {
                  if (!player) return;
                  setCurrentTime(player.getCurrentTime());
                  setDuration(player.getDuration() || video.durationSeconds);
                }, 500);
              }
            } else {
              if (progressTimer !== null) window.clearInterval(progressTimer);
              progressTimer = null;
              setCurrentTime(player.getCurrentTime());
              setStatus(data === 0 || data === 2 || data === 5 ? 'paused' : 'ready');
            }
          },
          onError: ({ data }) => {
            if (!active) return;
            setError(playerErrorMessage(data));
            setStatus('error');
          },
        },
      });
    }).catch((loadError: unknown) => {
      if (active) {
        setError(getErrorMessage(loadError));
        setStatus('error');
      }
    });

    return () => {
      active = false;
      if (progressTimer !== null) window.clearInterval(progressTimer);
      if (playerRef.current === player) playerRef.current = null;
      player?.destroy();
    };
  }, [video.id, video.durationSeconds, attempt]);

  function seek(value: number) {
    setCurrentTime(value);
    playerRef.current?.seekTo(value, true);
  }

  function setPlayerVolume(value: number) {
    volumeRef.current = value;
    setVolume(value);
    if (value === 0) playerRef.current?.mute();
    else {
      playerRef.current?.unMute();
      playerRef.current?.setVolume(value);
    }
  }

  function retry() {
    setStatus('loading');
    setError(null);
    setCurrentTime(0);
    setAttempt((current) => current + 1);
  }

  async function fullscreen() {
    const frame = mountRef.current?.querySelector('iframe');
    if (!frame) return;
    try {
      await frame.requestFullscreen();
    } catch (fullscreenError) {
      setError(`Fullscreen is unavailable: ${getErrorMessage(fullscreenError)}`);
      setStatus('error');
    }
  }

  return (
    <section className="space-y-3" aria-label={`Player: ${video.title}`}>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
        <div ref={mountRef} className="absolute inset-0 h-full w-full" />
        {status === 'loading' && <p role="status" className="absolute inset-0 grid place-items-center bg-black/70 text-sm">Loading video player…</p>}
        {status === 'error' && (
          <div role="alert" className="absolute inset-0 grid place-content-center gap-3 bg-black/90 p-5 text-center">
            <p>{error}</p>
            <button onClick={retry} className="mx-auto rounded-lg bg-white/10 px-4 py-2">Retry video</button>
            <a href={video.videoUrl} target="_blank" rel="noreferrer" className="text-sm underline">Open on YouTube</a>
          </div>
        )}
      </div>
      {status !== 'error' && (
        <div className="flex flex-wrap items-center gap-3" aria-label="Video controls">
          <button
            aria-label={status === 'playing' ? 'Pause video' : 'Play video'}
            onClick={() => status === 'playing' ? playerRef.current?.pauseVideo() : playerRef.current?.playVideo()}
            disabled={status === 'loading'}
            className="rounded-lg bg-white/10 px-3 py-2 disabled:opacity-50"
          >
            {status === 'playing' ? 'Pause' : 'Play'}
          </button>
          <input
            aria-label="Video progress"
            type="range"
            min="0"
            max={Math.max(duration, 1)}
            step="1"
            value={Math.min(currentTime, duration || 0)}
            onChange={(event) => seek(Number(event.target.value))}
            disabled={status === 'loading'}
            className="min-w-32 flex-1"
          />
          <span className="text-xs tabular-nums">{formatDuration(currentTime)} / {formatDuration(duration)}</span>
          <label className="flex items-center gap-2 text-xs">
            Volume
            <input aria-label="Video volume" type="range" min="0" max="100" value={volume} onChange={(event) => setPlayerVolume(Number(event.target.value))} />
          </label>
          <button onClick={() => void fullscreen()} className="rounded-lg bg-white/10 px-3 py-2 text-sm">Fullscreen</button>
        </div>
      )}
    </section>
  );
}

export function ZumbaVideoLibrary() {
  const [videos, setVideos] = useState<ZumbaVideo[]>([]);
  const [selected, setSelected] = useState<ZumbaVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('All');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setVideos(await api.getZumbaVideos());
    } catch (requestError) {
      setVideos([]);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const categories = ['All', ...new Set(videos.map((video) => video.category).filter((value): value is string => Boolean(value)))];
  const filteredVideos = filter === 'All' ? videos : videos.filter((video) => video.category === filter);

  return (
    <section className="mx-auto max-w-6xl space-y-6" aria-labelledby="zumba-heading">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-fuchsia-300">Move with the music</p>
        <h1 id="zumba-heading" className="mt-1 text-3xl font-black text-white">Zumba</h1>
        <p className="mt-1 text-sm text-slate-300">Choose a workout video and follow along at your own pace.</p>
      </header>
      {error && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">{error}<button onClick={() => void load()} className="ml-3 rounded-lg bg-white/10 px-3 py-1">Retry library</button></div>}
      {loading ? <p role="status">Loading Zumba videos…</p> : !error && videos.length === 0 ? (
        <p className="rounded-xl border border-white/10 p-5 text-slate-300">No videos are available right now. The video library has not been configured or its hosting service is unavailable.</p>
      ) : null}
      {selected && (
        <article className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 sm:p-6">
          <button onClick={() => setSelected(null)} className="rounded-lg bg-white/10 px-3 py-2 text-sm">← Back to videos</button>
          <ZumbaVideoPlayer key={selected.id} video={selected} />
          <div>
            <h2 className="text-xl font-bold">{selected.title}</h2>
            <p className="mt-1 text-sm text-slate-300">{formatDuration(selected.durationSeconds)} · {selected.category ?? 'Zumba workout'} · {selected.difficulty ?? 'Difficulty not specified'} · {selected.channelTitle}</p>
            {selected.description && <p className="mt-3 whitespace-pre-line text-sm text-slate-300">{selected.description}</p>}
          </div>
        </article>
      )}
      {!selected && !loading && filteredVideos.length > 0 && (
        <>
          <nav aria-label="Workout categories" className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button key={category} aria-pressed={filter === category} onClick={() => setFilter(category)} className={`rounded-full px-4 py-2 text-sm ${filter === category ? 'bg-fuchsia-500 text-white' : 'bg-white/10 text-slate-200'}`}>{category}</button>
            ))}
          </nav>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video) => (
              <button key={video.id} onClick={() => setSelected(video)} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70 text-left transition hover:border-fuchsia-400/50">
                <div className="relative aspect-video bg-black">
                  <img src={video.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                  <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-4xl text-white drop-shadow">▶</span>
                  <span className="absolute bottom-2 right-2 rounded bg-black/80 px-2 py-1 text-xs">{formatDuration(video.durationSeconds)}</span>
                </div>
                <div className="p-4">
                  <h2 className="line-clamp-2 font-bold text-white">{video.title}</h2>
                  <p className="mt-2 text-xs text-slate-300">{video.category ?? 'Zumba workout'} · {video.difficulty ?? 'Difficulty not specified'}</p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
