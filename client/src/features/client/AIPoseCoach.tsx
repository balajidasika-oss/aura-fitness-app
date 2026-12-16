import React, { useRef, useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as poseDetection from '@tensorflow-models/pose-detection';
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import '@tensorflow/tfjs-backend-cpu';
import '@tensorflow/tfjs-converter';
import {
  Camera,
  Activity,
  Maximize2,
  Minimize2,
  ScanEye,
  CheckCircle2,
  Info,
  ArrowLeft,
  Volume2,
  VolumeX,
  Upload,
  RefreshCw,
  Award,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { soundFx } from '../../utils/audio';
import { evaluateYogaPose, PoseEvaluationResult, PoseKeypoint } from '../../utils/poseEvaluator';
import confetti from 'canvas-confetti';

interface AIPoseCoachProps {
  onClose: () => void;
  onComplete: (asana: { name: string; duration: string }) => void;
  targetAsana: { name: string; image: string; duration: string; benefits: string };
}

const HOLD_TARGET_SECONDS = 8;

export const AIPoseCoach: React.FC<AIPoseCoachProps> = ({ onClose, onComplete, targetAsana }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoImgRef = useRef<HTMLImageElement>(null);

  const [isModelLoading, setIsModelLoading] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mode, setMode] = useState<'camera' | 'photo'>('camera');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);

  const [evalState, setEvalState] = useState<PoseEvaluationResult>({
    accuracy: 0,
    isAligned: false,
    cue: 'Initializing MoveNet Thunder…',
    detail: 'Step back so your head, torso, and limbs fit cleanly in frame.',
    metrics: [],
  });

  const [holdSeconds, setHoldSeconds] = useState(0);
  const [bestAccuracy, setBestAccuracy] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [voiceCoachOn, setVoiceCoachOn] = useState(true);
  const [videoRatio, setVideoRatio] = useState<number>(4 / 3);
  const [autoCompleted, setAutoCompleted] = useState(false);

  const detectorRef = useRef<poseDetection.PoseDetector | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const reqFrameRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const isDetectingRef = useRef<boolean>(false);
  const smoothedKeypointsRef = useRef<{ [key: string]: { x: number; y: number } }>({});
  const lastUiSyncRef = useRef<number>(0);
  const lastAlignedTickRef = useRef<number>(0);
  const lastVoiceCueRef = useRef<{ msg: string; ts: number }>({ msg: '', ts: 0 });
  const holdAccumRef = useRef<number>(0);
  const bestAccRef = useRef<number>(0);
  const prevAlignedRef = useRef<boolean>(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const speakCue = useCallback(
    (msg: string) => {
      if (!voiceCoachOn || soundFx.getMuted() || !('speechSynthesis' in window)) return;
      const now = Date.now();
      if (lastVoiceCueRef.current.msg === msg && now - lastVoiceCueRef.current.ts < 6000) return;
      if (now - lastVoiceCueRef.current.ts < 3500) return;
      lastVoiceCueRef.current = { msg, ts: now };
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(msg);
        utt.rate = 1.05;
        utt.pitch = 1.0;
        utt.volume = 0.85;
        window.speechSynthesis.speak(utt);
      } catch {
        // Ignore speech synthesis errors on unsupported browsers
      }
    },
    [voiceCoachOn]
  );

  const drawSkeletonOverlay = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      keypoints: PoseKeypoint[],
      evaluation: PoseEvaluationResult,
      shouldMirrorText: boolean
    ) => {
      ctx.clearRect(0, 0, width, height);

      const neonColor = evaluation.isAligned
        ? '#10b981'
        : evaluation.accuracy >= 50
        ? '#f59e0b'
        : '#38bdf8';

      const connections = poseDetection.util.getAdjacentPairs(poseDetection.SupportedModels.MoveNet);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      connections.forEach(([i, j]) => {
        const kp1 = keypoints[i];
        const kp2 = keypoints[j];
        if (kp1 && kp2 && (kp1.score ?? 0) > 0.35 && (kp2.score ?? 0) > 0.35) {
          ctx.beginPath();
          ctx.moveTo(kp1.x, kp1.y);
          ctx.lineTo(kp2.x, kp2.y);
          ctx.lineWidth = 6;
          ctx.strokeStyle = neonColor;
          ctx.shadowBlur = 14;
          ctx.shadowColor = neonColor;
          ctx.stroke();

          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#ffffff';
          ctx.shadowBlur = 0;
          ctx.stroke();
        }
      });

      const pulse = Math.sin(Date.now() / 160) * 2.5 + 6;
      keypoints.forEach((kp) => {
        if ((kp.score ?? 0) <= 0.35) return;
        ctx.beginPath();
        ctx.arc(kp.x, kp.y, pulse, 0, 2 * Math.PI);
        ctx.lineWidth = 2;
        ctx.strokeStyle = neonColor;
        ctx.shadowBlur = 10;
        ctx.shadowColor = neonColor;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(kp.x, kp.y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 0;
        ctx.fill();
      });

      // Draw biomechanical protractor arcs + upright readable degree readouts
      evaluation.metrics.forEach((m) => {
        const angle1 = Math.atan2(m.a.y - m.vertex.y, m.a.x - m.vertex.x);
        const angle2 = Math.atan2(m.c.y - m.vertex.y, m.c.x - m.vertex.x);
        const arcRadius = Math.max(22, Math.min(34, width * 0.045));
        const metricColor = m.isAligned ? '#34d399' : '#fbbf24';

        let diff = angle2 - angle1;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;

        ctx.beginPath();
        ctx.arc(m.vertex.x, m.vertex.y, arcRadius, angle1, angle1 + diff, diff < 0);
        ctx.lineWidth = 3;
        ctx.strokeStyle = metricColor;
        ctx.stroke();

        // Draw readable pill next to vertex (un-mirror text if canvas is CSS-mirrored!)
        ctx.save();
        ctx.translate(m.vertex.x, m.vertex.y - 16);
        if (shouldMirrorText) {
          ctx.scale(-1, 1);
        }
        const label = `${m.degrees}°`;
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        const textWidth = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(7, 17, 18, 0.82)';
        ctx.strokeStyle = metricColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const boxW = textWidth + 12;
        const boxH = 20;
        ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 1);
        ctx.restore();
      });
    },
    []
  );

  const ensureDetectorLoaded = useCallback(async () => {
    if (detectorRef.current) return detectorRef.current;
    try {
      await tf.setBackend('webgl');
    } catch {
      await tf.setBackend('cpu');
    }
    await tf.ready();
    const detector = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
      modelType: poseDetection.movenet.modelType.SINGLEPOSE_THUNDER,
    });
    detectorRef.current = detector;
    return detector;
  }, []);

  const handlePoseCompletion = useCallback(() => {
    if (autoCompleted) return;
    setAutoCompleted(true);
    try {
      const prevBest = Number(localStorage.getItem('aura_best_pose_accuracy') || 0);
      if (bestAccRef.current > prevBest) {
        localStorage.setItem('aura_best_pose_accuracy', String(bestAccRef.current));
      }
    } catch {
      // ignore storage failure
    }
    confetti({
      particleCount: 140,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#10B981', '#06B6D4', '#8B5CF6'],
    });
    soundFx.playSuccessChime();
    onComplete(targetAsana);
  }, [autoCompleted, onComplete, targetAsana]);

  const stopCamera = useCallback(() => {
    if (reqFrameRef.current) {
      cancelAnimationFrame(reqFrameRef.current);
      reqFrameRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const detectPoseLoop = useCallback(async () => {
    if (!isMountedRef.current || mode !== 'camera') return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const detector = detectorRef.current;

    if (!video || !canvas || !detector || video.readyState < 2) {
      reqFrameRef.current = requestAnimationFrame(detectPoseLoop);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (video.videoWidth > 0 && video.videoHeight > 0) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        setVideoRatio(video.videoWidth / video.videoHeight);
      }
    }

    if (!isDetectingRef.current) {
      isDetectingRef.current = true;
      try {
        const poses = await detector.estimatePoses(video);
        if (!isMountedRef.current) return;

        if (poses.length > 0) {
          const rawKeypoints = poses[0].keypoints;
          const EMA_ALPHA = 0.65;
          const keypoints: PoseKeypoint[] = rawKeypoints.map((kp) => {
            if (!kp.name) return kp;
            const prev = smoothedKeypointsRef.current[kp.name];
            if (prev && (kp.score ?? 0) > 0.25) {
              const nx = prev.x + EMA_ALPHA * (kp.x - prev.x);
              const ny = prev.y + EMA_ALPHA * (kp.y - prev.y);
              smoothedKeypointsRef.current[kp.name] = { x: nx, y: ny };
              return { ...kp, x: nx, y: ny };
            } else if ((kp.score ?? 0) > 0.25) {
              smoothedKeypointsRef.current[kp.name] = { x: kp.x, y: kp.y };
            }
            return kp;
          });

          const evaluation = evaluateYogaPose(targetAsana.name, keypoints);
          drawSkeletonOverlay(
            ctx,
            canvas.width,
            canvas.height,
            keypoints,
            evaluation,
            facingMode === 'user'
          );

          const now = Date.now();
          if (evaluation.accuracy > bestAccRef.current) {
            bestAccRef.current = evaluation.accuracy;
          }

          if (evaluation.isAligned) {
            if (lastAlignedTickRef.current > 0) {
              const dt = (now - lastAlignedTickRef.current) / 1000;
              holdAccumRef.current = Math.min(HOLD_TARGET_SECONDS, holdAccumRef.current + dt);
            }
            lastAlignedTickRef.current = now;
            if (!prevAlignedRef.current) {
              soundFx.playCheerSound();
              prevAlignedRef.current = true;
            }
          } else {
            lastAlignedTickRef.current = 0;
            prevAlignedRef.current = false;
          }

          // Throttle React UI updates to ~10 Hz to avoid 60fps re-renders
          if (now - lastUiSyncRef.current > 100) {
            lastUiSyncRef.current = now;
            setEvalState(evaluation);
            setBestAccuracy(bestAccRef.current);
            setHoldSeconds(Number(holdAccumRef.current.toFixed(1)));
            if (!evaluation.isAligned && evaluation.accuracy < 65) {
              speakCue(evaluation.cue);
            } else if (evaluation.isAligned && holdAccumRef.current >= 1 && holdAccumRef.current < 1.3) {
              speakCue('Great alignment! Hold steady.');
            }
          }

          if (holdAccumRef.current >= HOLD_TARGET_SECONDS && !autoCompleted) {
            handlePoseCompletion();
          }
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      } catch {
        // Skip dropped frames gracefully
      } finally {
        isDetectingRef.current = false;
      }
    }

    if (isMountedRef.current && mode === 'camera') {
      reqFrameRef.current = requestAnimationFrame(detectPoseLoop);
    }
  }, [
    autoCompleted,
    drawSkeletonOverlay,
    facingMode,
    handlePoseCompletion,
    mode,
    speakCue,
    targetAsana.name,
  ]);

  const startCameraSession = useCallback(async () => {
    setIsModelLoading(true);
    setCameraError(null);
    smoothedKeypointsRef.current = {};
    stopCamera();

    try {
      await ensureDetectorLoaded();
      if (!isMountedRef.current) return;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Live webcam is unavailable in this browser environment.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          if (!videoRef.current) return;
          videoRef.current.play().catch(() => {});
          if (videoRef.current.videoWidth && videoRef.current.videoHeight) {
            setVideoRatio(videoRef.current.videoWidth / videoRef.current.videoHeight);
          }
          setIsModelLoading(false);
          setEvalState((prev) => ({
            ...prev,
            cue: 'Step into frame to begin alignment',
            detail: 'Stand 1.5–2.5m back with full body visible.',
          }));
          reqFrameRef.current = requestAnimationFrame(detectPoseLoop);
        };
      }
    } catch (err: any) {
      if (!isMountedRef.current) return;
      setIsModelLoading(false);
      setCameraError(
        err?.message || 'Camera access blocked or unavailable. You can still use Photo Pose Analysis below.'
      );
    }
  }, [detectPoseLoop, ensureDetectorLoaded, facingMode, stopCamera]);

  useEffect(() => {
    isMountedRef.current = true;
    if (mode === 'camera') {
      startCameraSession();
    } else {
      stopCamera();
    }

    return () => {
      isMountedRef.current = false;
      stopCamera();
      try {
        window.speechSynthesis?.cancel();
      } catch {}
    };
  }, [mode, startCameraSession, stopCamera]);

  useEffect(() => {
    return () => {
      if (detectorRef.current) {
        detectorRef.current.dispose();
        detectorRef.current = null;
      }
    };
  }, []);

  const handleAnalyzePhoto = async (file: File) => {
    soundFx.playTapSound();
    stopCamera();
    setMode('photo');
    setCameraError(null);
    setIsModelLoading(true);
    const url = URL.createObjectURL(file);
    setUploadedPhotoUrl(url);

    try {
      const detector = await ensureDetectorLoaded();
      const img = new Image();
      img.src = url;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      setVideoRatio(img.naturalWidth / img.naturalHeight);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const poses = await detector.estimatePoses(img);
      setIsModelLoading(false);

      if (poses.length > 0) {
        const evaluation = evaluateYogaPose(targetAsana.name, poses[0].keypoints);
        drawSkeletonOverlay(ctx, canvas.width, canvas.height, poses[0].keypoints, evaluation, false);
        setEvalState(evaluation);
        bestAccRef.current = Math.max(bestAccRef.current, evaluation.accuracy);
        setBestAccuracy(bestAccRef.current);
        if (evaluation.isAligned) {
          soundFx.playSuccessChime();
          try {
            const prevBest = Number(localStorage.getItem('aura_best_pose_accuracy') || 0);
            if (evaluation.accuracy > prevBest) {
              localStorage.setItem('aura_best_pose_accuracy', String(evaluation.accuracy));
            }
          } catch {}
        }
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setEvalState({
          accuracy: 0,
          isAligned: false,
          cue: 'No full body pose detected in photo',
          detail: 'Try a clearer, well-lit full-body photo facing the posture.',
          metrics: [],
        });
      }
    } catch (err: any) {
      setIsModelLoading(false);
      setCameraError(err?.message || 'Could not analyze uploaded photo.');
    }
  };

  const holdPct = Math.min(100, (holdSeconds / HOLD_TARGET_SECONDS) * 100);

  return createPortal(
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-xl animate-fade-in-up ${
        isFullscreen ? 'p-0' : 'p-2 md:p-5'
      }`}
    >
      <div
        className={`relative glass-card-elevated flex flex-col overflow-hidden border border-[var(--border-medium)] ${
          isFullscreen ? 'w-full h-full rounded-none' : 'w-full h-full max-w-7xl max-h-[920px] rounded-[2rem]'
        }`}
      >
        {/* Top Floating Glass Bar */}
        <div className="relative z-30 flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-glass-elevated)] backdrop-blur-2xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ScanEye className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                  Aura AI Pose Coach
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  MoveNet Thunder
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] font-semibold truncate">
                {targetAsana.name}
                {evalState.detectedPhase ? ` · ${evalState.detectedPhase}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundFx.playTapSound();
                setVoiceCoachOn((v) => !v);
              }}
              className="btn-icon"
              title={voiceCoachOn ? 'Mute Voice Coach' : 'Enable Voice Coach'}
            >
              {voiceCoachOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="px-3 py-2 rounded-2xl btn-ghost text-xs font-bold flex items-center gap-1.5"
              title="Analyze a Yoga Photo"
            >
              <Upload className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Photo Check</span>
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleAnalyzePhoto(f);
              }}
            />

            {mode === 'photo' ? (
              <button
                type="button"
                onClick={() => {
                  soundFx.playTapSound();
                  setUploadedPhotoUrl(null);
                  setMode('camera');
                }}
                className="px-3 py-2 rounded-2xl btn-ghost text-xs font-bold flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4 text-emerald-400" />
                <span className="hidden sm:inline">Live Cam</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundFx.playTapSound();
                  setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
                }}
                className="btn-icon"
                title="Switch Front/Rear Camera"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFx.playTapSound();
                setIsFullscreen((v) => !v);
              }}
              className="btn-icon hidden sm:flex"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTapSound();
                onClose();
              }}
              className="px-3.5 py-2 flex items-center gap-1.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 transition border border-rose-500/30 font-bold text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 flex flex-col md:flex-row relative w-full h-full overflow-hidden">
          {/* LEFT / BOTTOM PANEL: Reference + Biomechanical Readouts */}
          <div className="order-2 md:order-1 w-full md:w-[340px] lg:w-[380px] h-[42%] md:h-full border-t md:border-t-0 md:border-r border-[var(--border-subtle)] bg-[var(--bg-surface-1)] flex flex-col overflow-y-auto z-10">
            {/* Reference Posture Preview */}
            <div className="relative h-28 md:h-48 shrink-0 border-b border-[var(--border-subtle)] p-3">
              <img
                src={targetAsana.image}
                alt={targetAsana.name}
                className="w-full h-full object-cover rounded-2xl border border-[var(--border-subtle)]"
              />
              <div className="absolute inset-3 rounded-2xl bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-white">
                <span className="text-[11px] font-bold flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-emerald-400" />
                  Reference Form
                </span>
                <span className="text-[10px] font-mono bg-black/50 backdrop-blur px-2 py-0.5 rounded-full border border-white/15">
                  {targetAsana.duration}
                </span>
              </div>
            </div>

            {/* Live Accuracy + Stability Hold Meter */}
            <div className="p-4 md:p-5 space-y-4 flex-1 flex flex-col">
              <div className="surface-card-elevated p-4 space-y-3 border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Form Alignment
                  </span>
                  <span
                    className={`text-sm font-black font-mono ${
                      evalState.accuracy >= 75
                        ? 'text-emerald-500 dark:text-emerald-400'
                        : evalState.accuracy >= 50
                        ? 'text-amber-500 dark:text-amber-400'
                        : 'text-sky-500 dark:text-sky-400'
                    }`}
                  >
                    {evalState.accuracy}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[var(--bg-void)] overflow-hidden border border-[var(--border-subtle)]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      evalState.accuracy >= 75
                        ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                        : evalState.accuracy >= 50
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                        : 'bg-gradient-to-r from-sky-500 to-indigo-400'
                    }`}
                    style={{ width: `${evalState.accuracy}%` }}
                  />
                </div>

                {/* Stability Hold Lock Bar */}
                <div className="pt-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                    Hold Challenge
                  </span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">
                    {holdSeconds.toFixed(1)}s / {HOLD_TARGET_SECONDS}s
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-void)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-200"
                    style={{ width: `${holdPct}%` }}
                  />
                </div>
              </div>

              {/* Live Angle Metrics Pills */}
              {evalState.metrics.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {evalState.metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border text-xs ${
                        m.isAligned
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-[10px] uppercase">{m.label}</span>
                        <span className="font-mono">{m.degrees}°</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">Target: {m.targetLabel}</div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-rose-500" />
                  Posture Benefits
                </h4>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{targetAsana.benefits}</p>
              </div>

              {bestAccuracy > 0 && (
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-400" />
                    Session Peak Score
                  </span>
                  <span className="font-mono font-bold text-[var(--text-primary)]">{bestAccuracy}%</span>
                </div>
              )}

              <div className="mt-auto pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={handlePoseCompletion}
                  className="w-full py-3.5 rounded-2xl btn-primary font-bold text-sm flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{holdSeconds >= HOLD_TARGET_SECONDS ? 'Log Completed Mastery' : 'Complete Session'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT / TOP PANEL: Pixel-Synced Camera + Skeleton Canvas */}
          <div className="order-1 md:order-2 flex-1 w-full h-[58%] md:h-full relative flex items-center justify-center bg-[#05080a] overflow-hidden p-2 sm:p-4">
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 via-transparent to-cyan-500/10 pointer-events-none" />

            {isModelLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#071112]/90 backdrop-blur-md z-30 p-6 text-center">
                <div className="relative w-20 h-20 mb-5 flex items-center justify-center">
                  <div className="absolute inset-0 border-4 border-white/10 rounded-full" />
                  <div className="absolute inset-0 border-4 border-t-emerald-400 rounded-full animate-spin" />
                  <ScanEye className="w-8 h-8 text-emerald-400 animate-pulse" />
                </div>
                <h2 className="text-lg font-bold text-white tracking-tight">Calibrating MoveNet Thunder</h2>
                <p className="text-xs text-slate-300 mt-1.5 max-w-xs">
                  Loading real-time 17-joint biometric skeleton &amp; protractor engine…
                </p>
              </div>
            )}

            {cameraError && mode === 'camera' && !isModelLoading ? (
              <div className="relative z-20 max-w-md w-full glass-card-elevated p-6 rounded-3xl text-center space-y-4 border border-amber-500/30">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-base font-bold text-[var(--text-primary)]">Camera Not Active</h4>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{cameraError}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={startCameraSession}
                    className="flex-1 py-2.5 px-4 rounded-xl btn-ghost text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Retry Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="flex-1 py-2.5 px-4 rounded-xl btn-primary text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-4 h-4" />
                    Analyze Pose Photo
                  </button>
                </div>
              </div>
            ) : (
              /* Intrinsic Box Stage guarantees 1:1 pixel match between video/photo & canvas */
              <div className="relative inline-flex items-center justify-center max-w-full max-h-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black">
                {mode === 'photo' && uploadedPhotoUrl ? (
                  <img
                    ref={photoImgRef}
                    src={uploadedPhotoUrl}
                    alt="Pose analysis upload"
                    className="max-w-full max-h-full w-auto h-auto block"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    style={{ aspectRatio: String(videoRatio) }}
                    className={`max-w-full max-h-full w-auto h-auto block opacity-85 ${
                      facingMode === 'user' ? 'scale-x-[-1]' : ''
                    }`}
                  />
                )}

                <canvas
                  ref={canvasRef}
                  className={`absolute inset-0 w-full h-full pointer-events-none z-10 ${
                    mode === 'camera' && facingMode === 'user' ? 'scale-x-[-1]' : ''
                  }`}
                />
              </div>
            )}

            {/* Floating Live Coaching HUD */}
            {!isModelLoading && !(cameraError && mode === 'camera') && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-md pointer-events-none">
                <div
                  className={`p-3.5 sm:p-4 rounded-2xl backdrop-blur-xl border transition-all duration-300 flex items-center justify-between gap-3 shadow-2xl ${
                    evalState.isAligned
                      ? 'bg-emerald-950/85 border-emerald-400/60'
                      : 'bg-slate-950/85 border-white/15'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          evalState.isAligned ? 'bg-emerald-400 animate-ping' : 'bg-sky-400 animate-pulse'
                        }`}
                      />
                      <h4 className="text-sm font-bold text-white truncate">{evalState.cue}</h4>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{evalState.detail}</p>
                  </div>

                  <div
                    className={`w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center font-mono text-xs font-black border ${
                      evalState.isAligned
                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-300'
                        : 'bg-white/10 border-white/15 text-sky-300'
                    }`}
                  >
                    {evalState.accuracy}%
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
