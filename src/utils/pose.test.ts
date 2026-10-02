import { describe, expect, it } from 'vitest';
import {
  assessYogaPose,
  asanaProfiles,
  PoseStabilizer,
  poseStartupErrorMessage,
  summarizePoseSession,
} from './pose';
import type { PosePoint } from './pose';

function blankLandmarks(): PosePoint[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
}

function mountainPose(): PosePoint[] {
  const points = blankLandmarks();
  Object.assign(points, {
    11: { x: 0.45, y: 0.3, visibility: 0.95 },
    12: { x: 0.55, y: 0.3, visibility: 0.95 },
    13: { x: 0.44, y: 0.4, visibility: 0.95 },
    14: { x: 0.56, y: 0.4, visibility: 0.95 },
    15: { x: 0.43, y: 0.53, visibility: 0.95 },
    16: { x: 0.57, y: 0.53, visibility: 0.95 },
    23: { x: 0.46, y: 0.5, visibility: 0.95 },
    24: { x: 0.54, y: 0.5, visibility: 0.95 },
    25: { x: 0.46, y: 0.7, visibility: 0.95 },
    26: { x: 0.54, y: 0.7, visibility: 0.95 },
    27: { x: 0.49, y: 0.9, visibility: 0.95 },
    28: { x: 0.51, y: 0.9, visibility: 0.95 },
  });
  return points;
}

function warriorPose(): PosePoint[] {
  const points = blankLandmarks();
  Object.assign(points, {
    11: { x: 0.4, y: 0.3, visibility: 0.95 },
    12: { x: 0.6, y: 0.3, visibility: 0.95 },
    13: { x: 0.3, y: 0.3, visibility: 0.95 },
    14: { x: 0.7, y: 0.3, visibility: 0.95 },
    15: { x: 0.2, y: 0.3, visibility: 0.95 },
    16: { x: 0.8, y: 0.3, visibility: 0.95 },
    23: { x: 0.44, y: 0.5, visibility: 0.95 },
    24: { x: 0.56, y: 0.5, visibility: 0.95 },
    25: { x: 0.4, y: 0.65, visibility: 0.95 },
    26: { x: 0.68, y: 0.55, visibility: 0.95 },
    27: { x: 0.45, y: 0.65, visibility: 0.95 },
    28: { x: 0.8, y: 0.55, visibility: 0.95 },
  });
  return points;
}

describe('asana assessment geometry and confidence', () => {
  it('advertises only the two implemented asanas with original reference images and instructions', () => {
    expect(asanaProfiles.map((pose) => pose.id)).toEqual(['tadasana', 'virabhadrasana-ii']);
    for (const pose of asanaProfiles) {
      expect(pose.referenceImage).toMatch(/^\/asanas\/.+\.svg$/);
      expect(pose.instructions.length).toBeGreaterThan(1);
      expect(pose.targetAlignment.length).toBeGreaterThan(1);
      expect(pose.commonMistakes.length).toBeGreaterThan(1);
    }
  });

  it('recognizes high-confidence target geometry for Mountain and Warrior II', () => {
    expect(assessYogaPose(mountainPose(), 1, 'tadasana')).toMatchObject({
      state: 'recognized',
      pose: 'Tadasana (Mountain)',
      progress: 100,
      confidence: 95,
    });
    expect(assessYogaPose(warriorPose(), 1, 'virabhadrasana-ii')).toMatchObject({
      state: 'recognized',
      pose: 'Virabhadrasana II (Warrior II)',
      progress: 100,
    });
  });

  it('returns person count, missing landmark, crop, and visibility states instead of confident feedback', () => {
    expect(assessYogaPose([], 0).state).toBe('no-person');
    expect(assessYogaPose(mountainPose(), 2).state).toBe('multiple-people');

    const missing = mountainPose();
    delete missing[28];
    expect(assessYogaPose(missing).state).toBe('incomplete-body');

    const cropped = mountainPose();
    cropped[27] = { ...cropped[27], x: 1.1 };
    expect(assessYogaPose(cropped).state).toBe('incomplete-body');

    const lowConfidence = mountainPose();
    lowConfidence[25] = { ...lowConfidence[25], visibility: 0.25 };
    expect(assessYogaPose(lowConfidence)).toMatchObject({ state: 'poor-visibility', pose: null, visibilityQuality: 'low' });
  });

  it('asks a user who is too far from the camera to move closer', () => {
    const distant = mountainPose().map((point) => ({
      ...point,
      x: 0.5 + (point.x - 0.5) * 0.2,
      y: 0.5 + (point.y - 0.5) * 0.2,
    }));
    expect(assessYogaPose(distant)).toMatchObject({
      state: 'body-too-far',
      pose: null,
      corrections: [],
    });
  });

  it('provides the most important single correction for a slightly and substantially incorrect pose', () => {
    const slightlyIncorrect = mountainPose();
    for (const index of [11, 12, 13, 14, 15, 16]) {
      slightlyIncorrect[index] = { ...slightlyIncorrect[index], x: slightlyIncorrect[index].x + 0.08 };
    }
    const slight = assessYogaPose(slightlyIncorrect);
    expect(slight.state).toBe('unsupported');
    expect(slight.progress).toBe(75);
    expect(slight.corrections).toHaveLength(1);
    expect(slight.corrections[0]).toContain('shoulders centered');

    const major = warriorPose();
    major[15] = { ...major[15], y: 0.8 };
    major[16] = { ...major[16], y: 0.8 };
    major[25] = { ...major[25], y: 0.52 };
    const majorAssessment = assessYogaPose(major, 1, 'virabhadrasana-ii');
    expect(majorAssessment.state).toBe('unsupported');
    expect(majorAssessment.corrections).toHaveLength(1);
  });

  it('is consistent under a mirrored camera preview and different body proportions', () => {
    const source = warriorPose();
    const mirrored = source.map((point) => ({ ...point, x: 1 - point.x }));
    expect(assessYogaPose(source, 1, 'virabhadrasana-ii').state).toBe('recognized');
    expect(assessYogaPose(mirrored, 1, 'virabhadrasana-ii').state).toBe('recognized');

    const largerPerson = source.map((point) => ({
      ...point,
      x: 0.5 + (point.x - 0.5) * 0.75,
      y: 0.5 + (point.y - 0.5) * 0.75,
    }));
    expect(assessYogaPose(largerPerson, 1, 'virabhadrasana-ii').state).toBe('recognized');
  });

  it('does not recognize a narrow or leaning Warrior II stance', () => {
    const narrow = warriorPose();
    narrow[26] = { ...narrow[26], x: 0.56, y: 0.65 };
    narrow[28] = { ...narrow[28], x: 0.56, y: 0.7 };
    expect(assessYogaPose(narrow, 1, 'virabhadrasana-ii').corrections[0]).toContain('wider stance');

    const leaning = warriorPose();
    leaning[11] = { ...leaning[11], x: 0.65 };
    leaning[12] = { ...leaning[12], x: 0.85 };
    expect(assessYogaPose(leaning, 1, 'virabhadrasana-ii').state).toBe('unsupported');
  });

  it('stabilizes a matching pose before confirmation and clears on changed geometry', () => {
    const stabilizer = new PoseStabilizer(1200);
    const correct = assessYogaPose(mountainPose());
    expect(stabilizer.update(correct, 1000)).toBeNull();
    expect(stabilizer.update(correct, 1800)).toBeNull();
    expect(stabilizer.update(correct, 2200)).toBe('Tadasana (Mountain)');
    expect(stabilizer.update(assessYogaPose(mountainPose(), 0), 2300)).toBeNull();
    expect(stabilizer.update(correct, 2400)).toBeNull();
  });

  it('reports camera errors specifically and summarizes only held poses', () => {
    expect(poseStartupErrorMessage(new DOMException('denied', 'NotAllowedError'))).toContain('Camera permission is required');
    expect(poseStartupErrorMessage(new DOMException('missing', 'NotFoundError'))).toContain('No camera was found');
    expect(summarizePoseSession(1000, 12_500, { 'Tadasana (Mountain)': 4200 })).toEqual({
      elapsedSeconds: 11,
      recognized: [{ pose: 'Tadasana (Mountain)', seconds: 4 }],
    });
  });
});
