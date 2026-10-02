export interface PosePoint {
  x: number;
  y: number;
  visibility?: number;
}

export type SupportedAsanaId = 'tadasana' | 'virabhadrasana-ii';
export type SupportedAsanaName = 'Tadasana (Mountain)' | 'Virabhadrasana II (Warrior II)';

export interface PoseCheck {
  id: string;
  label: string;
  passed: boolean;
  correction: string;
}

interface AssessmentBase {
  visibilityQuality: 'low' | 'fair' | 'clear';
  confidence: number;
  checks: PoseCheck[];
  progress: number;
}

export type PoseAssessment =
  | (AssessmentBase & { state: 'no-person' | 'multiple-people' | 'incomplete-body' | 'body-too-far' | 'poor-visibility' | 'unsupported'; pose: null; corrections: string[] })
  | (AssessmentBase & { state: 'recognized'; pose: SupportedAsanaName; corrections: [] });

export interface PoseSessionSummary {
  elapsedSeconds: number;
  recognized: Array<{ pose: SupportedAsanaName; seconds: number }>;
}

export interface AsanaProfile {
  id: SupportedAsanaId;
  name: SupportedAsanaName;
  referenceImage: string;
  description: string;
  instructions: string[];
  targetAlignment: string[];
  commonMistakes: string[];
}

export const asanaProfiles: AsanaProfile[] = [
  {
    id: 'tadasana',
    name: 'Tadasana (Mountain)',
    referenceImage: '/asanas/tadasana.svg',
    description: 'A neutral standing posture with an upright trunk, straight but unlocked legs, and arms resting by the sides.',
    instructions: ['Face the camera and stand with your whole body visible.', 'Bring your feet close, stand tall, and let both arms rest alongside your body.', 'Keep your shoulders relaxed over your hips; do not lock your knees.'],
    targetAlignment: ['Both knees appear extended.', 'Ankles are close relative to hip width.', 'Shoulder and hip centers are aligned.', 'Both arms are straight and relaxed by the sides.'],
    commonMistakes: ['Feet too far apart', 'Arms lifted away from the sides', 'Leaning the trunk'],
  },
  {
    id: 'virabhadrasana-ii',
    name: 'Virabhadrasana II (Warrior II)',
    referenceImage: '/asanas/warrior-ii.svg',
    description: 'A wide standing pose with arms extended at shoulder height and one knee bent while the other leg remains long.',
    instructions: ['Face the camera with your full body visible and step into a wide stance.', 'Extend both arms out at shoulder height.', 'Bend one knee while keeping the opposite leg straight; keep your trunk upright.'],
    targetAlignment: ['Both arms are extended near shoulder height.', 'One knee is bent while the other leg remains extended.', 'Feet form a wide base relative to hip width.', 'Shoulders stay centered over the pelvis.'],
    commonMistakes: ['Narrow stance', 'Arms dropping or lifting', 'Both knees bent or both straight', 'Leaning the trunk'],
  },
];

const requiredLandmarks = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

function angle(a: PosePoint, b: PosePoint, c: PosePoint): number {
  const ab = { x: a.x - b.x, y: a.y - b.y };
  const cb = { x: c.x - b.x, y: c.y - b.y };
  const magnitude = Math.hypot(ab.x, ab.y) * Math.hypot(cb.x, cb.y);
  if (magnitude === 0) return 0;
  const cosine = (ab.x * cb.x + ab.y * cb.y) / magnitude;
  return Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI;
}

type UnrecognizedPoseState = Exclude<PoseAssessment['state'], 'recognized'>;

function result(
  state: 'recognized',
  checks?: PoseCheck[],
  visibilityQuality?: AssessmentBase['visibilityQuality'],
  confidence?: number,
): Extract<PoseAssessment, { state: 'recognized' }>;
function result(
  state: UnrecognizedPoseState,
  checks?: PoseCheck[],
  visibilityQuality?: AssessmentBase['visibilityQuality'],
  confidence?: number,
): Extract<PoseAssessment, { pose: null }>;
function result(
  state: PoseAssessment['state'],
  checks: PoseCheck[] = [],
  visibilityQuality: AssessmentBase['visibilityQuality'] = 'clear',
  confidence = 0,
): PoseAssessment {
  const progress = checks.length
    ? Math.round(checks.filter((check) => check.passed).length / checks.length * 100)
    : 0;
  const corrections = checks.filter((check) => !check.passed).map((check) => check.correction);
  return state === 'recognized'
    ? { state, pose: checks.some((check) => check.id.startsWith('warrior')) ? 'Virabhadrasana II (Warrior II)' : 'Tadasana (Mountain)', visibilityQuality, confidence, checks, progress, corrections: [] as const }
    : { state, pose: null, visibilityQuality, confidence, checks, progress, corrections };
}

export function assessYogaPose(
  points: PosePoint[],
  personCount = 1,
  target: SupportedAsanaId = 'tadasana',
): PoseAssessment {
  if (personCount === 0) return result('no-person', [], 'low');
  if (personCount > 1) return result('multiple-people', [], 'low');
  const selected = requiredLandmarks.map((index) => points[index]);
  if (selected.some((point) => !point || !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
    return result('incomplete-body', [], 'low');
  }
  if (selected.some((point) => point.x < 0.015 || point.x > 0.985 || point.y < 0.015 || point.y > 0.985)) {
    return result('incomplete-body', [], 'low');
  }
  const minVisibility = Math.min(...selected.map((point) => point.visibility ?? 0));
  if (minVisibility < 0.6) return result('poor-visibility', [], 'low', Math.round(minVisibility * 100));
  const bodyHeight = Math.max(...selected.map((point) => point.y)) - Math.min(...selected.map((point) => point.y));
  if (bodyHeight < 0.18) return result('body-too-far', [], 'fair', Math.round(minVisibility * 100));

  const p = (index: number) => points[index];
  const leftKnee = angle(p(23), p(25), p(27));
  const rightKnee = angle(p(24), p(26), p(28));
  const shoulderWidth = Math.hypot(p(11).x - p(12).x, p(11).y - p(12).y);
  const hipWidth = Math.hypot(p(23).x - p(24).x, p(23).y - p(24).y);
  const ankleSeparation = Math.hypot(p(27).x - p(28).x, p(27).y - p(28).y);
  const shoulderCenter = { x: (p(11).x + p(12).x) / 2, y: (p(11).y + p(12).y) / 2 };
  const hipCenter = { x: (p(23).x + p(24).x) / 2, y: (p(23).y + p(24).y) / 2 };
  const centerOffset = Math.abs(shoulderCenter.x - hipCenter.x);
  const torsoLength = Math.hypot(shoulderCenter.x - hipCenter.x, shoulderCenter.y - hipCenter.y);
  const torsoTiltDegrees = Math.abs(Math.atan2(shoulderCenter.x - hipCenter.x, hipCenter.y - shoulderCenter.y) * 180 / Math.PI);
  const armsStraight = angle(p(11), p(13), p(15)) >= 150 && angle(p(12), p(14), p(16)) >= 150;
  const armLevel = Math.abs(p(15).y - p(11).y) <= Math.max(0.06, shoulderWidth * 0.25)
    && Math.abs(p(16).y - p(12).y) <= Math.max(0.06, shoulderWidth * 0.25);
  const visibilityQuality = minVisibility >= 0.8 ? 'clear' : 'fair';
  const confidence = Math.round(minVisibility * 100);

  const checks: PoseCheck[] = target === 'tadasana'
    ? [
        { id: 'mountain-knees', label: 'Legs extended', passed: leftKnee >= 160 && rightKnee >= 160, correction: leftKnee < rightKnee ? 'Straighten your left knee slightly.' : 'Straighten your right knee slightly.' },
        { id: 'mountain-feet', label: 'Feet close', passed: hipWidth > 0 && ankleSeparation / hipWidth <= 0.75, correction: 'Bring your feet closer together.' },
        { id: 'mountain-arms', label: 'Arms relaxed by sides', passed: armsStraight && p(15).y > p(11).y && p(16).y > p(12).y
          && Math.abs(p(15).x - p(23).x) < Math.max(0.12, shoulderWidth * 0.9)
          && Math.abs(p(16).x - p(24).x) < Math.max(0.12, shoulderWidth * 0.9),
        correction: 'Let both straight arms rest alongside your body.' },
        { id: 'mountain-trunk', label: 'Trunk upright and centered', passed: torsoLength > 0 && centerOffset / torsoLength <= 0.3 && torsoTiltDegrees <= 15, correction: 'Keep your shoulders centered over your hips and your trunk upright.' },
      ]
    : [
        { id: 'warrior-arms', label: 'Arms straight and level', passed: armsStraight && armLevel, correction: !armsStraight ? 'Straighten both arms.' : 'Raise or lower your arms until they are level with your shoulders.' },
        { id: 'warrior-knee', label: 'One knee bent, the other extended', passed: (leftKnee >= 70 && leftKnee <= 125 && rightKnee >= 155) || (rightKnee >= 70 && rightKnee <= 125 && leftKnee >= 155), correction: leftKnee < 155 && rightKnee < 155 ? 'Straighten one leg while bending the other knee.' : leftKnee > 125 && rightKnee > 125 ? 'Bend one knee while keeping the other leg long.' : leftKnee < 155 ? 'Bend your left knee a little more.' : 'Bend your right knee a little more.' },
        { id: 'warrior-stance', label: 'Wide, stable stance', passed: hipWidth > 0 && ankleSeparation / hipWidth >= 1.5, correction: 'Step your feet farther apart for a wider stance.' },
        { id: 'warrior-trunk', label: 'Trunk upright and centered', passed: torsoLength > 0 && centerOffset / torsoLength <= 0.35 && torsoTiltDegrees <= 18, correction: 'Keep your trunk upright and centered over your hips.' },
      ];
  const isCorrect = checks.every((check) => check.passed);
  if (isCorrect) return result('recognized', checks, visibilityQuality, confidence);
  const assessed = result('unsupported', checks, visibilityQuality, confidence);
  return { ...assessed, corrections: assessed.corrections.slice(0, 1) };
}

export class PoseStabilizer {
  private candidate: SupportedAsanaName | null = null;
  private candidateSince: number | null = null;
  private confirmed: SupportedAsanaName | null = null;
  private readonly holdMilliseconds: number;

  constructor(holdMilliseconds = 1200) {
    this.holdMilliseconds = holdMilliseconds;
  }

  update(assessment: PoseAssessment, now: number): SupportedAsanaName | null {
    if (assessment.state !== 'recognized') {
      this.candidate = null;
      this.candidateSince = null;
      this.confirmed = null;
      return null;
    }
    if (this.candidate !== assessment.pose) {
      this.candidate = assessment.pose;
      this.candidateSince = now;
      this.confirmed = null;
      return null;
    }
    if (this.candidateSince !== null && now - this.candidateSince >= this.holdMilliseconds) {
      this.confirmed = assessment.pose;
    }
    return this.confirmed;
  }
}

export function summarizePoseSession(
  startedAt: number,
  endedAt: number,
  recognizedMilliseconds: Partial<Record<SupportedAsanaName, number>>,
): PoseSessionSummary {
  const recognized = asanaProfiles
    .map(({ name }) => ({ pose: name, seconds: Math.round(Math.max(0, recognizedMilliseconds[name] ?? 0) / 1000) }))
    .filter(({ seconds }) => seconds > 0);
  return {
    elapsedSeconds: Math.floor(Math.max(0, endedAt - startedAt) / 1000),
    recognized,
  };
}

export function poseStartupErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return 'Camera permission is required for pose correction. Allow access in your browser settings and try again.';
  }
  if (error instanceof DOMException && error.name === 'NotFoundError') {
    return 'No camera was found. Connect or select a camera and try again.';
  }
  const reason = error instanceof Error ? error.message : 'unknown startup error';
  return `Could not start the camera or load the pose model. Check camera permission and network access, then retry. (${reason})`;
}
