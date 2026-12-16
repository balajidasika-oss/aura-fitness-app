export interface PoseKeypoint {
  x: number;
  y: number;
  score?: number;
  name?: string;
}

export interface JointAngleMetric {
  label: string;
  vertex: { x: number; y: number };
  a: { x: number; y: number };
  c: { x: number; y: number };
  degrees: number;
  targetLabel: string;
  isAligned: boolean;
}

export interface PoseEvaluationResult {
  accuracy: number;
  isAligned: boolean;
  cue: string;
  detail: string;
  metrics: JointAngleMetric[];
  detectedPhase?: string;
}

export function calculateAngle(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): number {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) angle = 360 - angle;
  return Math.round(angle);
}

function getKP(keypoints: PoseKeypoint[], name: string): PoseKeypoint | undefined {
  return keypoints.find((k) => k.name === name);
}

function pickBestSide(
  left: PoseKeypoint | undefined,
  right: PoseKeypoint | undefined,
  minScore = 0.35
): PoseKeypoint | undefined {
  const lScore = left?.score ?? 0;
  const rScore = right?.score ?? 0;
  if (lScore >= rScore && lScore >= minScore) return left;
  if (rScore > lScore && rScore >= minScore) return right;
  return undefined;
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function scoreRange(val: number, minTarget: number, maxTarget: number, falloff = 35): number {
  if (val >= minTarget && val <= maxTarget) return 100;
  const dist = val < minTarget ? minTarget - val : val - maxTarget;
  return clamp(100 - (dist / falloff) * 100);
}

export function evaluateYogaPose(asanaName: string, keypoints: PoseKeypoint[]): PoseEvaluationResult {
  const validCount = keypoints.filter((k) => (k.score ?? 0) > 0.35).length;

  if (validCount < 6) {
    return {
      accuracy: 0,
      isAligned: false,
      cue: 'Step back into full view',
      detail: 'Position yourself 1.5–2.5m back so head, torso, and limbs are visible.',
      metrics: [],
    };
  }

  const lShoulder = getKP(keypoints, 'left_shoulder');
  const rShoulder = getKP(keypoints, 'right_shoulder');
  const lElbow = getKP(keypoints, 'left_elbow');
  const rElbow = getKP(keypoints, 'right_elbow');
  const lWrist = getKP(keypoints, 'left_wrist');
  const rWrist = getKP(keypoints, 'right_wrist');
  const lHip = getKP(keypoints, 'left_hip');
  const rHip = getKP(keypoints, 'right_hip');
  const lKnee = getKP(keypoints, 'left_knee');
  const rKnee = getKP(keypoints, 'right_knee');
  const lAnkle = getKP(keypoints, 'left_ankle');
  const rAnkle = getKP(keypoints, 'right_ankle');
  const nose = getKP(keypoints, 'nose');

  // Choose the clearest profile side when needed
  const lSideConf = (lShoulder?.score ?? 0) + (lHip?.score ?? 0) + (lAnkle?.score ?? 0);
  const rSideConf = (rShoulder?.score ?? 0) + (rHip?.score ?? 0) + (rAnkle?.score ?? 0);
  const useLeft = lSideConf >= rSideConf;

  const shoulder = useLeft ? pickBestSide(lShoulder, rShoulder) : pickBestSide(rShoulder, lShoulder);
  const elbow = useLeft ? pickBestSide(lElbow, rElbow) : pickBestSide(rElbow, lElbow);
  const wrist = useLeft ? pickBestSide(lWrist, rWrist) : pickBestSide(rWrist, lWrist);
  const hip = useLeft ? pickBestSide(lHip, rHip) : pickBestSide(rHip, lHip);
  const knee = useLeft ? pickBestSide(lKnee, rKnee) : pickBestSide(rKnee, lKnee);
  const ankle = useLeft ? pickBestSide(lAnkle, rAnkle) : pickBestSide(rAnkle, lAnkle);

  const nameLower = asanaName.toLowerCase();

  // 1. DOWNWARD DOG
  if (nameLower.includes('downward dog') || nameLower.includes('adho mukha')) {
    if (!shoulder || !hip || !ankle) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Show side profile in frame',
        detail: 'Turn sideways so shoulders, hips, and heels are visible.',
        metrics: [],
      };
    }

    const hipAngle = calculateAngle(shoulder, hip, ankle);
    const hipElevated = hip.y < shoulder.y && hip.y < ankle.y;
    const kneeAngle = knee ? calculateAngle(hip, knee, ankle) : 165;

    const hipScore = scoreRange(hipAngle, 55, 115, 40);
    const kneeScore = scoreRange(kneeAngle, 140, 180, 45);
    const elevationScore = hipElevated ? 100 : 25;
    const accuracy = clamp(hipScore * 0.55 + kneeScore * 0.25 + elevationScore * 0.2);

    const metrics: JointAngleMetric[] = [
      {
        label: 'Hip Pike',
        a: shoulder,
        vertex: hip,
        c: ankle,
        degrees: hipAngle,
        targetLabel: '55–115°',
        isAligned: hipAngle >= 55 && hipAngle <= 115,
      },
    ];
    if (knee) {
      metrics.push({
        label: 'Knee Line',
        a: hip,
        vertex: knee,
        c: ankle,
        degrees: kneeAngle,
        targetLabel: '140–180°',
        isAligned: kneeAngle >= 140,
      });
    }

    if (!hipElevated) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Lift hips toward the ceiling',
        detail: 'Form an inverted V-shape with your hips as the highest point.',
        metrics,
      };
    }
    if (hipAngle < 55) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Walk feet slightly back',
        detail: `Hip pike is tight (${hipAngle}°). Lengthen your spine cleanly.`,
        metrics,
      };
    }
    if (hipAngle > 115) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Push hips higher & press chest back',
        detail: `Hip angle ${hipAngle}° — deepen the hinge to target 55–115°.`,
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Ideal Inverted-V Alignment!',
      detail: `Great spine length (${hipAngle}° hip pike). Press heels gently down.`,
      metrics,
    };
  }

  // 2. PLANK POSE
  if (nameLower.includes('plank') || nameLower.includes('kumbhakasana')) {
    if (!shoulder || !hip || !ankle) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Keep side profile in view',
        detail: 'Ensure shoulders, hips, and ankles stay visible along the mat.',
        metrics: [],
      };
    }

    const lineAngle = calculateAngle(shoulder, hip, ankle);
    const bodySpanX = Math.abs(shoulder.x - ankle.x);
    const bodySpanY = Math.abs(shoulder.y - ankle.y);
    const isHorizontal = bodySpanX > bodySpanY * 0.9;

    const lineScore = scoreRange(lineAngle, 155, 180, 35);
    const horizontalScore = isHorizontal ? 100 : 30;
    const accuracy = clamp(lineScore * 0.75 + horizontalScore * 0.25);

    const metrics: JointAngleMetric[] = [
      {
        label: 'Body Line',
        a: shoulder,
        vertex: hip,
        c: ankle,
        degrees: lineAngle,
        targetLabel: '155–180°',
        isAligned: lineAngle >= 155,
      },
    ];

    if (!isHorizontal) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Get into horizontal plank on mat',
        detail: 'Place hands under shoulders and extend legs straight behind you.',
        metrics,
      };
    }
    if (lineAngle < 155) {
      const hipsHigh = hip.y < (shoulder.y + ankle.y) / 2;
      return {
        accuracy,
        isAligned: false,
        cue: hipsHigh ? 'Lower hips slightly in line' : 'Engage core — lift sagging hips',
        detail: `Torso-leg line is ${lineAngle}°. Aim for a rigid 160–180° bridge.`,
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Rock-solid Plank Alignment!',
      detail: `Strong neutral spine (${lineAngle}°). Squeeze glutes & breathe steady.`,
      metrics,
    };
  }

  // 3. WARRIOR II
  if (nameLower.includes('warrior') || nameLower.includes('virabhadrasana')) {
    const hasLeftArm = lShoulder && lWrist && lHip && (lShoulder.score ?? 0) > 0.35 && (lWrist.score ?? 0) > 0.35;
    const hasRightArm = rShoulder && rWrist && rHip && (rShoulder.score ?? 0) > 0.35 && (rWrist.score ?? 0) > 0.35;

    if (!hasLeftArm && !hasRightArm) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Face camera with arms open',
        detail: 'Spread both arms wide at shoulder height in full view.',
        metrics: [],
      };
    }

    const metrics: JointAngleMetric[] = [];
    const armScores: number[] = [];

    if (hasLeftArm && lHip && lShoulder && lWrist) {
      const deg = calculateAngle(lHip, lShoulder, lWrist);
      armScores.push(scoreRange(deg, 72, 112, 35));
      metrics.push({
        label: 'L Arm',
        a: lHip,
        vertex: lShoulder,
        c: lWrist,
        degrees: deg,
        targetLabel: '75–110°',
        isAligned: deg >= 72 && deg <= 112,
      });
    }
    if (hasRightArm && rHip && rShoulder && rWrist) {
      const deg = calculateAngle(rHip, rShoulder, rWrist);
      armScores.push(scoreRange(deg, 72, 112, 35));
      metrics.push({
        label: 'R Arm',
        a: rHip,
        vertex: rShoulder,
        c: rWrist,
        degrees: deg,
        targetLabel: '75–110°',
        isAligned: deg >= 72 && deg <= 112,
      });
    }

    let legScore = 80;
    if (lHip && lKnee && lAnkle && rHip && rKnee && rAnkle && (lKnee.score ?? 0) > 0.35 && (rKnee.score ?? 0) > 0.35) {
      const lKneeDeg = calculateAngle(lHip, lKnee, lAnkle);
      const rKneeDeg = calculateAngle(rHip, rKnee, rAnkle);
      const bentDeg = Math.min(lKneeDeg, rKneeDeg);
      const straightDeg = Math.max(lKneeDeg, rKneeDeg);
      const bentScore = scoreRange(bentDeg, 80, 138, 35);
      const straightScore = scoreRange(straightDeg, 150, 180, 35);
      legScore = (bentScore + straightScore) / 2;

      const bentSide = lKneeDeg <= rKneeDeg;
      metrics.push({
        label: 'Front Knee',
        a: bentSide ? lHip : rHip,
        vertex: bentSide ? lKnee : rKnee,
        c: bentSide ? lAnkle : rAnkle,
        degrees: bentDeg,
        targetLabel: '85–130°',
        isAligned: bentDeg >= 80 && bentDeg <= 138,
      });
    }

    const avgArm = armScores.reduce((s, v) => s + v, 0) / armScores.length;
    const accuracy = clamp(avgArm * 0.65 + legScore * 0.35);

    if (avgArm < 75) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Raise arms parallel to the floor',
        detail: 'Extend fingertips outward at true shoulder level (90° from torso).',
        metrics,
      };
    }
    if (legScore < 70) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Bend deeper into your front lunge',
        detail: 'Sink hips slightly while keeping your back leg strong and straight.',
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Powerful Warrior II Stance!',
      detail: 'Shoulders relaxed, arms leveled, strong lunge grounding.',
      metrics,
    };
  }

  // 4. TRIANGLE POSE
  if (nameLower.includes('triangle') || nameLower.includes('trikonasana')) {
    if (!shoulder || !hip || !ankle) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Show full stance in frame',
        detail: 'Stand wide facing the camera with arms outstretched.',
        metrics: [],
      };
    }
    const kneeDeg = knee ? calculateAngle(hip, knee, ankle) : 165;
    const legScore = scoreRange(kneeDeg, 148, 180, 35);
    const armDeg = wrist ? calculateAngle(hip, shoulder, wrist) : 85;
    const armScore = scoreRange(armDeg, 65, 135, 40);
    const torsoHinge = calculateAngle(shoulder, hip, ankle);
    const hingeScore = scoreRange(torsoHinge, 70, 145, 45);

    const accuracy = clamp(legScore * 0.4 + armScore * 0.35 + hingeScore * 0.25);
    const metrics: JointAngleMetric[] = [];
    if (knee) {
      metrics.push({
        label: 'Lead Knee',
        a: hip,
        vertex: knee,
        c: ankle,
        degrees: kneeDeg,
        targetLabel: '150–180°',
        isAligned: kneeDeg >= 148,
      });
    }
    if (wrist) {
      metrics.push({
        label: 'Reach Line',
        a: hip,
        vertex: shoulder,
        c: wrist,
        degrees: armDeg,
        targetLabel: '65–135°',
        isAligned: armDeg >= 65 && armDeg <= 135,
      });
    }

    if (legScore < 70) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Straighten both knees gently',
        detail: 'Avoid locking; keep front leg long while hinging sideways.',
        metrics,
      };
    }
    if (torsoHinge > 145) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Reach sideways over your front leg',
        detail: 'Hinge cleanly from your hip crease and extend your top arm up.',
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Open & Balanced Triangle Pose!',
      detail: 'Chest open toward sky, clean side-body extension.',
      metrics,
    };
  }

  // 5. TREE POSE (Real Balance Asymmetry Check — never passes when standing on 2 feet!)
  if (nameLower.includes('tree') || nameLower.includes('vrksasana')) {
    if (!lHip || !rHip || !lKnee || !rKnee || !lAnkle || !rAnkle) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Show full legs from hips to ankles',
        detail: 'Step back so both feet and knees fit inside the frame.',
        metrics: [],
      };
    }

    const lKneeDeg = calculateAngle(lHip, lKnee, lAnkle);
    const rKneeDeg = calculateAngle(rHip, rKnee, rAnkle);
    const standingDeg = Math.max(lKneeDeg, rKneeDeg);
    const liftedDeg = Math.min(lKneeDeg, rKneeDeg);
    const liftedIsLeft = lKneeDeg <= rKneeDeg;

    const avgBodyHeight = Math.abs(((lShoulder?.y ?? lHip.y) + (rShoulder?.y ?? rHip.y)) / 2 - Math.max(lAnkle.y, rAnkle.y));
    const ankleLiftRatio = avgBodyHeight > 20 ? Math.abs(lAnkle.y - rAnkle.y) / avgBodyHeight : 0;

    const standingScore = scoreRange(standingDeg, 152, 180, 35);
    const bentScore = scoreRange(liftedDeg, 35, 130, 35);
    const liftScore = clamp((ankleLiftRatio / 0.14) * 100);

    const accuracy = clamp(standingScore * 0.35 + bentScore * 0.35 + liftScore * 0.3);

    const metrics: JointAngleMetric[] = [
      {
        label: 'Lifted Knee',
        a: liftedIsLeft ? lHip : rHip,
        vertex: liftedIsLeft ? lKnee : rKnee,
        c: liftedIsLeft ? lAnkle : rAnkle,
        degrees: liftedDeg,
        targetLabel: '<130°',
        isAligned: liftedDeg < 130,
      },
      {
        label: 'Stand Leg',
        a: liftedIsLeft ? rHip : lHip,
        vertex: liftedIsLeft ? rKnee : lKnee,
        c: liftedIsLeft ? rAnkle : lAnkle,
        degrees: standingDeg,
        targetLabel: '152–180°',
        isAligned: standingDeg >= 152,
      },
    ];

    if (ankleLiftRatio < 0.08 && liftedDeg > 135) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Lift one foot onto your calf or thigh',
        detail: 'Place raised foot cleanly above or below the standing knee (never on the knee).',
        metrics,
      };
    }
    if (standingDeg < 150) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Stand tall on your grounded leg',
        detail: 'Engage your standing quad and lengthen upward through your crown.',
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Centered Tree Balance!',
      detail: `Steady standing leg (${standingDeg}°) with lifted knee (${liftedDeg}°). Soft gaze forward.`,
      metrics,
    };
  }

  // 6. COBRA POSE
  if (nameLower.includes('cobra') || nameLower.includes('bhujangasana')) {
    if (!shoulder || !hip) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Position side profile on the mat',
        detail: 'Keep shoulders, elbows, and hips clearly visible from the side.',
        metrics: [],
      };
    }
    const elbowDeg = elbow && wrist ? calculateAngle(shoulder, elbow, wrist) : 145;
    const chestLifted = shoulder.y < hip.y;
    const backLiftAngle = ankle ? calculateAngle(shoulder, hip, ankle) : 135;

    const liftScore = chestLifted ? scoreRange(backLiftAngle, 115, 162, 30) : 20;
    const elbowScore = scoreRange(elbowDeg, 105, 178, 40);
    const accuracy = clamp(liftScore * 0.65 + elbowScore * 0.35);

    const metrics: JointAngleMetric[] = [];
    if (ankle) {
      metrics.push({
        label: 'Spine Arch',
        a: shoulder,
        vertex: hip,
        c: ankle,
        degrees: backLiftAngle,
        targetLabel: '115–162°',
        isAligned: backLiftAngle >= 115 && backLiftAngle <= 162,
      });
    }
    if (elbow && wrist) {
      metrics.push({
        label: 'Elbow Press',
        a: shoulder,
        vertex: elbow,
        c: wrist,
        degrees: elbowDeg,
        targetLabel: '105–178°',
        isAligned: elbowDeg >= 105,
      });
    }

    if (!chestLifted) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Lift chest gently off the mat',
        detail: 'Roll shoulders back and press gently through your palms.',
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Graceful Cobra Extension!',
      detail: 'Shoulders away from ears, ribs lifting cleanly.',
      metrics,
    };
  }

  // 7. BRIDGE POSE
  if (nameLower.includes('bridge') || nameLower.includes('setu')) {
    if (!shoulder || !hip || !knee || !ankle) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Keep full side profile on mat',
        detail: 'Lie supine with knees bent and feet planted hip-width.',
        metrics: [],
      };
    }

    const hipLine = calculateAngle(shoulder, hip, knee);
    const kneeBend = calculateAngle(hip, knee, ankle);
    const hipScore = scoreRange(hipLine, 138, 180, 35);
    const kneeScore = scoreRange(kneeBend, 55, 125, 35);
    const accuracy = clamp(hipScore * 0.6 + kneeScore * 0.4);

    const metrics: JointAngleMetric[] = [
      {
        label: 'Hip Bridge',
        a: shoulder,
        vertex: hip,
        c: knee,
        degrees: hipLine,
        targetLabel: '138–180°',
        isAligned: hipLine >= 138,
      },
      {
        label: 'Knee Bend',
        a: hip,
        vertex: knee,
        c: ankle,
        degrees: kneeBend,
        targetLabel: '55–125°',
        isAligned: kneeBend >= 55 && kneeBend <= 125,
      },
    ];

    if (kneeBend > 130) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Bring heels closer to glutes',
        detail: `Knee angle is ${kneeBend}°. Bend knees closer to 85–105°.`,
        metrics,
      };
    }
    if (hipLine < 138) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Drive hips higher toward sky',
        detail: `Squeeze glutes until shoulders, hips, and knees align (${hipLine}°).`,
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Strong Elevated Bridge!',
      detail: `Clean shoulder-to-knee line (${hipLine}°). Keep neck relaxed.`,
      metrics,
    };
  }

  // 8. CHILD'S POSE
  if (nameLower.includes('child') || nameLower.includes('balasana')) {
    if (!shoulder || !hip || !knee) {
      return {
        accuracy: 15,
        isAligned: false,
        cue: 'Show side profile folded on mat',
        detail: 'Kneel and fold your torso forward over your thighs.',
        metrics: [],
      };
    }

    const kneeFold = ankle ? calculateAngle(hip, knee, ankle) : 65;
    const torsoLow = shoulder.y >= hip.y - 30;
    const foldScore = scoreRange(kneeFold, 25, 95, 45);
    const lowScore = torsoLow ? 100 : 30;
    const accuracy = clamp(foldScore * 0.55 + lowScore * 0.45);

    const metrics: JointAngleMetric[] = [];
    if (ankle) {
      metrics.push({
        label: 'Knee Fold',
        a: hip,
        vertex: knee,
        c: ankle,
        degrees: kneeFold,
        targetLabel: '<95°',
        isAligned: kneeFold <= 95,
      });
    }

    if (!torsoLow || kneeFold > 100) {
      return {
        accuracy,
        isAligned: false,
        cue: 'Sink hips to heels & fold forehead down',
        detail: 'Relax chest over thighs and stretch arms softly forward.',
        metrics,
      };
    }

    return {
      accuracy,
      isAligned: accuracy >= 75,
      cue: 'Deep Restorative Child’s Pose',
      detail: 'Breathe gently into your lower back and release shoulder tension.',
      metrics,
    };
  }

  // 9. SUN SALUTATION (Multi-Phase Flow Recognition)
  const armsOverhead =
    ((lWrist && lShoulder && lWrist.y < lShoulder.y - 25) ||
      (rWrist && rShoulder && rWrist.y < rShoulder.y - 25)) &&
    hip &&
    shoulder &&
    shoulder.y < hip.y;

  const isForwardFold =
    shoulder && hip && ankle && calculateAngle(shoulder, hip, ankle) < 120 && shoulder.y >= hip.y - 35;

  const isPlankFlow =
    shoulder && hip && ankle && calculateAngle(shoulder, hip, ankle) >= 150 && Math.abs(shoulder.x - ankle.x) > Math.abs(shoulder.y - ankle.y);

  if (armsOverhead) {
    const reachDeg = shoulder && hip && wrist ? calculateAngle(hip, shoulder, wrist) : 168;
    const accuracy = clamp(scoreRange(reachDeg, 145, 180, 35));
    return {
      accuracy,
      isAligned: accuracy >= 75,
      detectedPhase: 'Phase 1 · Upward Salute',
      cue: 'Great overhead reach — lengthen spine!',
      detail: 'Reach fingertips upward, then exhale cleanly into your forward fold.',
      metrics:
        shoulder && hip && wrist
          ? [
              {
                label: 'Overhead Reach',
                a: hip,
                vertex: shoulder,
                c: wrist,
                degrees: reachDeg,
                targetLabel: '145–180°',
                isAligned: reachDeg >= 145,
              },
            ]
          : [],
    };
  }

  if (isForwardFold && shoulder && hip && ankle) {
    const foldDeg = calculateAngle(shoulder, hip, ankle);
    const accuracy = clamp(scoreRange(foldDeg, 35, 115, 35));
    return {
      accuracy,
      isAligned: accuracy >= 75,
      detectedPhase: 'Phase 2 · Forward Fold',
      cue: 'Clean hip hinge — soften neck & shoulders',
      detail: `Fold angle ${foldDeg}°. Step back smoothly into Plank when ready.`,
      metrics: [
        {
          label: 'Hip Fold',
          a: shoulder,
          vertex: hip,
          c: ankle,
          degrees: foldDeg,
          targetLabel: '35–115°',
          isAligned: foldDeg <= 115,
        },
      ],
    };
  }

  if (isPlankFlow && shoulder && hip && ankle) {
    const lineDeg = calculateAngle(shoulder, hip, ankle);
    const accuracy = clamp(scoreRange(lineDeg, 150, 180, 35));
    return {
      accuracy,
      isAligned: accuracy >= 75,
      detectedPhase: 'Phase 3 · High Plank Flow',
      cue: 'Strong Plank transition!',
      detail: `Body line ${lineDeg}°. Flow through Cobra into Downward Dog.`,
      metrics: [
        {
          label: 'Plank Line',
          a: shoulder,
          vertex: hip,
          c: ankle,
          degrees: lineDeg,
          targetLabel: '150–180°',
          isAligned: lineDeg >= 150,
        },
      ],
    };
  }

  const headVisible = Boolean(nose && (nose.score ?? 0) > 0.35);
  return {
    accuracy: headVisible ? 42 : 25,
    isAligned: false,
    detectedPhase: 'Ready · Flow Detection',
    cue: 'Begin with arms raised overhead (Upward Salute)',
    detail: 'Move smoothly between Upward Salute, Forward Fold, and Plank.',
    metrics: [],
  };
}
