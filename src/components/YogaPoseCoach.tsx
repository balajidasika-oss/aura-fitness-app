import { useEffect, useRef, useState } from 'react';
import type { PoseLandmarker as PoseLandmarkerType } from '@mediapipe/tasks-vision';
import {
  assessYogaPose,
  asanaProfiles,
  PoseStabilizer,
  poseStartupErrorMessage,
  summarizePoseSession,
} from '../utils/pose';
import type { PoseAssessment, PoseSessionSummary, SupportedAsanaId, SupportedAsanaName, PosePoint } from '../utils/pose';

type CameraState = 'idle' | 'loading' | 'running' | 'unavailable' | 'error';
type CameraFacing = 'user' | 'environment';

interface InferenceStats {
  latencyMs: number;
  fps: number;
}

const poseConnections: Array<[number, number]> = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
];

function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}

function drawSkeleton(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  landmarks: PosePoint[],
  mirrored: boolean,
): void {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, bounds.width, bounds.height);
  const sourceWidth = video.videoWidth || bounds.width;
  const sourceHeight = video.videoHeight || bounds.height;
  const scale = Math.min(bounds.width / sourceWidth, bounds.height / sourceHeight);
  const renderedWidth = sourceWidth * scale;
  const renderedHeight = sourceHeight * scale;
  const offsetX = (bounds.width - renderedWidth) / 2;
  const offsetY = (bounds.height - renderedHeight) / 2;
  const point = (index: number) => {
    const landmark = landmarks[index];
    return {
      x: offsetX + (mirrored ? 1 - landmark.x : landmark.x) * renderedWidth,
      y: offsetY + landmark.y * renderedHeight,
    };
  };
  context.lineWidth = 3;
  context.strokeStyle = '#54e2d0';
  context.fillStyle = '#fff';
  context.shadowColor = '#072b2e';
  context.shadowBlur = 4;
  for (const [from, to] of poseConnections) {
    if ((landmarks[from].visibility ?? 0) < 0.55 || (landmarks[to].visibility ?? 0) < 0.55) continue;
    const start = point(from);
    const end = point(to);
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }
  for (const index of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    if ((landmarks[index].visibility ?? 0) < 0.55) continue;
    const position = point(index);
    context.beginPath();
    context.arc(position.x, position.y, 4, 0, Math.PI * 2);
    context.fill();
  }
}

export function YogaPoseCoach() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarkerType | null>(null);
  const frameRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastInferenceRef = useRef(0);
  const disposedRef = useRef(false);
  const sessionStartedAtRef = useRef<number | null>(null);
  const lastObservationAtRef = useRef<number | null>(null);
  const lastRecognizedPoseRef = useRef<SupportedAsanaName | null>(null);
  const recognizedMillisecondsRef = useRef<Partial<Record<SupportedAsanaName, number>>>({});
  const stabilizerRef = useRef(new PoseStabilizer());
  const statsWindowRef = useRef({ startedAt: 0, frames: 0, latencyTotal: 0 });
  const priorProgressRef = useRef<number | null>(null);
  const [state, setState] = useState<CameraState>('idle');
  const [cameraFacing, setCameraFacing] = useState<CameraFacing>('user');
  const [selectedAsana, setSelectedAsana] = useState<SupportedAsanaId>('tadasana');
  const [message, setMessage] = useState<string | null>(null);
  const [assessment, setAssessment] = useState<PoseAssessment | null>(null);
  const [confirmedPose, setConfirmedPose] = useState<SupportedAsanaName | null>(null);
  const [progressNote, setProgressNote] = useState<string | null>(null);
  const [inferenceStats, setInferenceStats] = useState<InferenceStats | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [summary, setSummary] = useState<PoseSessionSummary | null>(null);
  const profile = asanaProfiles.find((asana) => asana.id === selectedAsana) ?? asanaProfiles[0];

  function recordObservation(nextAssessment: PoseAssessment, observedAt: number) {
    const stablePose = stabilizerRef.current.update(nextAssessment, observedAt);
    const lastObservedAt = lastObservationAtRef.current;
    const lastPose = lastRecognizedPoseRef.current;
    if (lastObservedAt !== null && lastPose) {
      recognizedMillisecondsRef.current[lastPose] = (recognizedMillisecondsRef.current[lastPose] ?? 0)
        + Math.min(Math.max(0, observedAt - lastObservedAt), 1000);
    }
    lastObservationAtRef.current = observedAt;
    lastRecognizedPoseRef.current = stablePose;
    setConfirmedPose(stablePose);
    setAssessment(nextAssessment);
    if (priorProgressRef.current !== null && nextAssessment.progress > priorProgressRef.current) {
      setProgressNote('Alignment is improving.');
    } else if (priorProgressRef.current !== null && nextAssessment.progress < priorProgressRef.current) {
      setProgressNote('Alignment moved away from the target.');
    }
    priorProgressRef.current = nextAssessment.progress;
  }

  function finishSession(endedAt: number): PoseSessionSummary | null {
    const startedAt = sessionStartedAtRef.current;
    if (startedAt === null) return null;
    const lastObservedAt = lastObservationAtRef.current;
    const lastPose = lastRecognizedPoseRef.current;
    if (lastObservedAt !== null && lastPose) {
      recognizedMillisecondsRef.current[lastPose] = (recognizedMillisecondsRef.current[lastPose] ?? 0)
        + Math.min(Math.max(0, endedAt - lastObservedAt), 1000);
    }
    const sessionSummary = summarizePoseSession(startedAt, endedAt, recognizedMillisecondsRef.current);
    sessionStartedAtRef.current = null;
    lastObservationAtRef.current = null;
    lastRecognizedPoseRef.current = null;
    return sessionSummary;
  }

  function releaseResources() {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const canvas = overlayRef.current;
    if (canvas) {
      canvas.width = 1;
      canvas.height = 1;
    }
  }

  function stop() {
    const sessionSummary = finishSession(performance.now());
    releaseResources();
    if (sessionSummary) setSummary(sessionSummary);
    setConfirmedPose(null);
    setState('idle');
  }

  useEffect(() => {
    disposedRef.current = false;
    return () => {
      disposedRef.current = true;
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      landmarkerRef.current?.close();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function start() {
    setState('loading');
    setMessage(null);
    setAssessment(null);
    setConfirmedPose(null);
    setProgressNote(null);
    setInferenceStats(null);
    setSummary(null);
    setElapsedSeconds(0);
    priorProgressRef.current = null;
    recognizedMillisecondsRef.current = {};
    lastObservationAtRef.current = null;
    lastRecognizedPoseRef.current = null;
    stabilizerRef.current = new PoseStabilizer(1200);
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('unavailable');
      setMessage('Camera permission is required for pose correction. Use a supported browser over HTTPS or localhost.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: cameraFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (disposedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error('Camera preview could not be initialized.');
      video.srcObject = stream;
      await video.play();
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm',
      );
      const options = {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
        },
        runningMode: 'VIDEO' as const,
        numPoses: 2,
        minPoseDetectionConfidence: 0.65,
        minPosePresenceConfidence: 0.65,
        minTrackingConfidence: 0.65,
      };
      try {
        landmarkerRef.current = await PoseLandmarker.createFromOptions(fileset, {
          ...options,
          baseOptions: { ...options.baseOptions, delegate: 'GPU' },
        });
      } catch {
        landmarkerRef.current = await PoseLandmarker.createFromOptions(fileset, {
          ...options,
          baseOptions: { ...options.baseOptions, delegate: 'CPU' },
        });
      }
      if (disposedRef.current) {
        releaseResources();
        return;
      }
      const startedAt = performance.now();
      sessionStartedAtRef.current = startedAt;
      statsWindowRef.current = { startedAt, frames: 0, latencyTotal: 0 };
      lastInferenceRef.current = 0;
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds(Math.floor((performance.now() - startedAt) / 1000));
      }, 1000);
      setState('running');
      const detectFrame = (now: number) => {
        const currentVideo = videoRef.current;
        const landmarker = landmarkerRef.current;
        if (!currentVideo || !landmarker) return;
        try {
          if (currentVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && now - lastInferenceRef.current >= 250) {
            lastInferenceRef.current = now;
            const inferenceStart = performance.now();
            const result = landmarker.detectForVideo(currentVideo, now);
            const latencyMs = performance.now() - inferenceStart;
            const poses = result.landmarks;
            const rawPoints = poses[0]?.map((point) => ({ ...point })) ?? [];
            const frameAspect = currentVideo.videoHeight > 0 ? currentVideo.videoWidth / currentVideo.videoHeight : 1;
            const metricPoints = rawPoints.map((point) => ({ ...point, x: point.x * frameAspect }));
            const nextAssessment = assessYogaPose(metricPoints, poses.length, selectedAsana);
            if (poses.length) drawSkeleton(overlayRef.current!, currentVideo, rawPoints, cameraFacing === 'user');
            else overlayRef.current?.getContext('2d')?.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height);
            recordObservation(nextAssessment, now);
            const stats = statsWindowRef.current;
            stats.frames += 1;
            stats.latencyTotal += latencyMs;
            if (now - stats.startedAt >= 5000) {
              setInferenceStats({
                latencyMs: Math.round(stats.latencyTotal / stats.frames),
                fps: Math.round(stats.frames / ((now - stats.startedAt) / 1000) * 10) / 10,
              });
              statsWindowRef.current = { startedAt: now, frames: 0, latencyTotal: 0 };
            }
          }
          frameRef.current = requestAnimationFrame(detectFrame);
        } catch (error) {
          const sessionSummary = finishSession(performance.now());
          releaseResources();
          if (sessionSummary) setSummary(sessionSummary);
          if (!disposedRef.current) {
            setState('error');
            setMessage(`Pose analysis stopped because inference failed. ${poseStartupErrorMessage(error)}`);
          }
        }
      };
      frameRef.current = requestAnimationFrame(detectFrame);
    } catch (error) {
      if (disposedRef.current) return;
      const sessionSummary = finishSession(performance.now());
      releaseResources();
      if (sessionSummary) setSummary(sessionSummary);
      setState('error');
      setMessage(poseStartupErrorMessage(error));
    }
  }

  const assessmentHeading = assessment?.state === 'multiple-people'
    ? 'Please make sure only one person is visible.'
    : assessment?.state === 'no-person'
      ? 'Step into view so your full body is visible.'
      : assessment?.state === 'incomplete-body'
        ? 'Move back so your full body is visible.'
          : assessment?.state === 'body-too-far'
            ? 'Move a little closer so the coach can read your joints clearly.'
          : assessment?.state === 'poor-visibility'
          ? 'Lighting or visibility is too low. Try a brighter area.'
          : confirmedPose
            ? 'Great — hold this position.'
            : assessment?.state === 'recognized'
              ? 'Hold the pose while it is confirmed…'
              : assessment?.state === 'unsupported'
                ? assessment.corrections[0] ?? 'Adjust your alignment to match the reference.'
                : 'Analyzing your pose…';

  return (
    <section className="mx-auto max-w-6xl space-y-5" aria-labelledby="yoga-heading">
      <header>
        <h1 id="yoga-heading" className="text-2xl font-black">Yoga asana coach</h1>
        <p className="mt-1 text-sm text-slate-300">The reference illustrations are original. Pose landmarks are processed locally; camera frames are not uploaded. This offers observable alignment cues, not medical advice.</p>
      </header>
      <label className="block max-w-md text-sm">
        Choose an asana
        <select
          aria-label="Choose an asana"
          value={selectedAsana}
          disabled={state === 'loading' || state === 'running'}
          onChange={(event) => setSelectedAsana(event.target.value as SupportedAsanaId)}
          className="mt-1 block w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2"
        >
          {asanaProfiles.map((asana) => <option key={asana.id} value={asana.id}>{asana.name}</option>)}
        </select>
      </label>
      <div className="grid gap-5 lg:grid-cols-2">
        <article className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
          <img src={profile.referenceImage} alt={`Original reference illustration for ${profile.name}`} className="max-h-80 w-full rounded-xl object-contain" />
          <div>
            <h2 className="font-bold">{profile.name}</h2>
            <p className="mt-1 text-sm text-slate-300">{profile.description}</p>
          </div>
          <h3 className="text-sm font-semibold">How to set up</h3>
          <ol className="list-inside list-decimal space-y-1 text-sm text-slate-300">
            {profile.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
          </ol>
          <h3 className="text-sm font-semibold">Target alignment</h3>
          <ul className="list-inside list-disc space-y-1 text-sm text-slate-300">
            {profile.targetAlignment.map((rule) => <li key={rule}>{rule}</li>)}
          </ul>
          <p className="text-xs text-slate-400">Common mistakes: {profile.commonMistakes.join(' · ')}</p>
        </article>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              Camera
              <select
                aria-label="Camera facing"
                value={cameraFacing}
                disabled={state === 'loading' || state === 'running'}
                onChange={(event) => setCameraFacing(event.target.value as CameraFacing)}
                className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2"
              >
                <option value="user">Front</option>
                <option value="environment">Rear</option>
              </select>
            </label>
            {state === 'running' && <p role="timer" aria-label="Session elapsed">Elapsed: {formatDuration(elapsedSeconds)}</p>}
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
            <video ref={videoRef} muted playsInline className={`aspect-video w-full object-contain ${cameraFacing === 'user' ? 'scale-x-[-1]' : ''}`} aria-label={`${cameraFacing === 'user' ? 'Mirrored front' : 'Rear'} camera preview`} />
            <canvas ref={overlayRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${cameraFacing === 'user' ? 'scale-x-[-1]' : ''}`} />
          </div>
          {state === 'idle' && <button onClick={() => void start()} className="rounded-lg bg-violet-500/20 px-4 py-2">Start camera and pose correction</button>}
          {state === 'loading' && <p role="status">Loading pose model… Camera permission is required for pose correction.</p>}
          {state === 'unavailable' && <p role="alert" className="text-amber-200">{message}</p>}
          {state === 'error' && (
            <div role="alert" className="space-y-3 text-rose-200">
              <p>{message}</p>
              <button onClick={() => void start()} className="rounded-lg bg-white/10 px-4 py-2">Retry pose coach</button>
            </div>
          )}
          {state === 'running' && (
            <div aria-live="polite" className="space-y-3 rounded-xl border border-white/10 bg-slate-950/70 p-4">
              <h2 className={`font-bold ${confirmedPose ? 'text-emerald-200' : 'text-white'}`}>
                {confirmedPose ? `Correct pose confirmed: ${confirmedPose}` : assessmentHeading}
              </h2>
              {assessment && assessment.checks.length > 0 && (
                <>
                  <p className="text-sm text-slate-300">Target alignment: {assessment.progress}% · Landmark confidence: {assessment.confidence}% ({assessment.visibilityQuality})</p>
                  <ul className="space-y-1 text-sm">
                    {assessment.checks.map((check) => (
                      <li key={check.id} className={check.passed ? 'text-emerald-200' : 'text-slate-300'}>
                        {check.passed ? '✓' : '○'} {check.label}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {assessment?.state === 'unsupported' && assessment.corrections[0] && (
                <p className="text-sm text-amber-200" role="status">Next correction: {assessment.corrections[0]}</p>
              )}
              {progressNote && <p className="text-sm text-cyan-200">{progressNote}</p>}
              {inferenceStats && <p className="text-xs text-slate-400">Observed performance: {inferenceStats.fps} inferences/s · {inferenceStats.latencyMs} ms average inference latency</p>}
            </div>
          )}
          {state === 'running' && <button onClick={stop} className="rounded-lg bg-white/10 px-4 py-2">Stop session</button>}
        </div>
      </div>
      {summary && (
        <div className="rounded-xl border border-white/10 bg-slate-950/70 p-4" aria-live="polite">
          <h2 className="font-bold">Session observation summary</h2>
          <p className="mt-1 text-sm text-slate-300">Elapsed: {formatDuration(summary.elapsedSeconds)}</p>
          {summary.recognized.length
            ? summary.recognized.map(({ pose, seconds }) => <p key={pose} className="mt-1 text-sm text-slate-300">{pose} held: {formatDuration(seconds)}</p>)
            : <p className="mt-1 text-sm text-slate-300">No supported pose remained aligned long enough to confirm.</p>}
        </div>
      )}
    </section>
  );
}
