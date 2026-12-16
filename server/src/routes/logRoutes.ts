import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { DurableStore } from '../config/durableStore.js';

const router = Router();

// Ensure upload folders exist (Respect environment variables for persistent storage mounts)
const uploadBaseDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
const mealsDir = path.join(uploadBaseDir, 'meals');
const sessionsDir = path.join(uploadBaseDir, 'sessions');
const audioDir = path.join(uploadBaseDir, 'audio');
const avatarsDir = path.join(uploadBaseDir, 'avatars');

[uploadBaseDir, mealsDir, sessionsDir, audioDir, avatarsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure Multer for audio & images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'sessionPhoto') {
      cb(null, sessionsDir);
    } else if (file.fieldname === 'voiceNoteAudio' || file.fieldname === 'coachVoiceAudio') {
      cb(null, audioDir);
    } else if (file.fieldname === 'avatarPhoto') {
      cb(null, avatarsDir);
    } else {
      cb(null, mealsDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname) || (file.mimetype.includes('audio') ? '.webm' : '.jpg');
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 }, // 30MB max
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype.startsWith('image/') ||
      file.mimetype.startsWith('audio/') ||
      file.mimetype === 'video/webm'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only image and audio files are permitted.'));
    }
  },
});

function getLocalYMD(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (raw === undefined || raw === null) return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// GET /api/logs/today - Get today's log for active client
router.get('/today', async (req: Request, res: Response) => {
  try {
    const clientId = req.query.clientId as string;
    const date = (req.query.date as string) || getLocalYMD();

    if (!clientId) {
      return res.status(400).json({ success: false, message: 'clientId is required' });
    }

    const log = DurableStore.findLogByClientAndDate(clientId, date);
    return res.json({ success: true, data: log || null });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/logs/history/:clientId - Get all logs for a client
router.get('/history/:clientId', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const logs = DurableStore.findLogsByClient(clientId);
    const sorted = logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return res.json({ success: true, data: sorted });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/logs - Submit or partially update daily log without wiping other sections
router.post(
  '/',
  upload.fields([
    { name: 'mealPhotos', maxCount: 6 },
    { name: 'sessionPhoto', maxCount: 1 },
    { name: 'voiceNoteAudio', maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    try {
      const clientId = req.body.clientId;
      const date = req.body.date || getLocalYMD();

      if (!clientId) {
        return res.status(400).json({ success: false, message: 'clientId is required to submit a log' });
      }

      const existingLog: any = DurableStore.findLogByClientAndDate(clientId, date);
      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;

      const isRestDay =
        'isRestDay' in req.body
          ? req.body.isRestDay === 'true' || req.body.isRestDay === true
          : Boolean(existingLog?.isRestDay);

      const notes = 'notes' in req.body ? (req.body.notes || '') : (existingLog?.notes || '');

      // 1. Workout Data (Parse nested `workout` JSON OR flat fields; preserve existing if not included in this request)
      const hasWorkoutPayload =
        req.body.workout !== undefined ||
        req.body.muscleGroups !== undefined ||
        req.body.workoutTitle !== undefined ||
        req.body.totalWorkoutReps !== undefined;

      let workoutData = existingLog?.workout;
      if (hasWorkoutPayload) {
        const parsedWorkout = safeJsonParse<any>(req.body.workout, {});
        const muscleGroups =
          req.body.muscleGroups !== undefined
            ? safeJsonParse<any[]>(req.body.muscleGroups, [])
            : Array.isArray(parsedWorkout.muscleGroups)
            ? parsedWorkout.muscleGroups
            : existingLog?.workout?.muscleGroups || [];

        const totalWorkoutReps =
          muscleGroups.length > 0
            ? muscleGroups.reduce((sum: number, mg: any) => sum + (Number(mg.totalMuscleReps) || 0), 0)
            : Number(parsedWorkout.totalWorkoutReps ?? req.body.totalWorkoutReps ?? 0);

        const totalSessionDurationMinutes = Number(
          parsedWorkout.totalSessionDurationMinutes ??
            parsedWorkout.durationMinutes ??
            req.body.totalSessionDurationMinutes ??
            req.body.workoutDuration ??
            0
        );

        const targetMuscles = req.body.targetMuscles
          ? safeJsonParse<string[]>(req.body.targetMuscles, [])
          : parsedWorkout.targetMuscles || [];

        workoutData = {
          title: parsedWorkout.title || req.body.workoutTitle || 'Strength Session',
          category: parsedWorkout.category || req.body.workoutCategory || 'push',
          totalSessionDurationMinutes,
          durationMinutes: totalSessionDurationMinutes,
          intensity: parsedWorkout.intensity || req.body.workoutIntensity || 'high',
          totalWorkoutReps,
          muscleGroups,
          targetMuscles,
          exercises: parsedWorkout.exercises || [],
          exerciseDetails: parsedWorkout.exerciseDetails || [],
          summary: parsedWorkout.summary || req.body.workoutSummary || '',
        };
      }

      // 2. Cardio Metrics (Parse nested `cardio` JSON OR flat fields; preserve existing if omitted)
      const hasCardioPayload =
        req.body.cardio !== undefined ||
        req.body.cardioType !== undefined ||
        req.body.cardioDistanceKm !== undefined ||
        req.body.cardioDurationMinutes !== undefined ||
        req.body.stairmasterFloors !== undefined;

      let cardioData = existingLog?.cardio || existingLog?.running;
      if (hasCardioPayload) {
        const parsedCardio = safeJsonParse<any>(req.body.cardio, {});
        cardioData = {
          activityType: parsedCardio.activityType || req.body.cardioType || 'running',
          distanceKm: Number(parsedCardio.distanceKm ?? req.body.cardioDistanceKm ?? 0),
          durationMinutes: Number(parsedCardio.durationMinutes ?? req.body.cardioDurationMinutes ?? 0),
          pace: parsedCardio.pace ?? req.body.cardioPace ?? '',
          inclinePercentage: Number(parsedCardio.inclinePercentage ?? req.body.cardioIncline ?? 0),
          stairmasterFloors: Number(parsedCardio.stairmasterFloors ?? req.body.stairmasterFloors ?? 0),
          stairmasterLevel: Number(parsedCardio.stairmasterLevel ?? req.body.stairmasterLevel ?? 0),
          heartRateAvg: Number(parsedCardio.heartRateAvg ?? req.body.cardioHeartRate ?? 0),
          caloriesBurned: Number(parsedCardio.caloriesBurned ?? req.body.cardioCalories ?? 0),
        };
      }

      // 3. Yoga / Studio Metrics (Preserve existing if omitted)
      let yogaData = existingLog?.yoga;
      if (req.body.yoga !== undefined) {
        yogaData = safeJsonParse<any>(req.body.yoga, existingLog?.yoga);
      }

      // 4. Uploaded Media & Meals (Preserve existing unless explicitly updated)
      let postWorkoutPhoto: string | undefined = existingLog?.postWorkoutPhoto || existingLog?.photoUrl;
      if (files?.sessionPhoto?.[0]) {
        postWorkoutPhoto = `/uploads/sessions/${files.sessionPhoto[0].filename}`;
      } else if ('postWorkoutPhoto' in req.body) {
        postWorkoutPhoto = req.body.postWorkoutPhoto || undefined;
      }

      let voiceNoteUrl: string | undefined = existingLog?.voiceNoteUrl || existingLog?.audioVoiceNoteUrl;
      if (files?.voiceNoteAudio?.[0]) {
        voiceNoteUrl = `/uploads/audio/${files.voiceNoteAudio[0].filename}`;
      } else if ('audioVoiceNoteUrl' in req.body || 'voiceNoteUrl' in req.body) {
        voiceNoteUrl = req.body.audioVoiceNoteUrl || req.body.voiceNoteUrl || undefined;
      }

      const hasMealsPayload =
        req.body.existingMeals !== undefined ||
        (files?.mealPhotos && files.mealPhotos.length > 0);

      let mealsData: any[] = existingLog?.meals || [];
      if (hasMealsPayload) {
        const baseMeals =
          req.body.existingMeals !== undefined
            ? safeJsonParse<any[]>(req.body.existingMeals, [])
            : existingLog?.meals || [];
        const newMealsMeta = safeJsonParse<any[]>(req.body.newMealsData, []);
        mealsData = [...baseMeals];

        if (files?.mealPhotos) {
          files.mealPhotos.forEach((file, idx) => {
            const photoPath = `/uploads/meals/${file.filename}`;
            const mealMeta = newMealsMeta[idx] || {};
            mealsData.push({
              type: mealMeta.type || 'snack',
              caption: mealMeta.caption || 'Meal logged',
              calories: Number(mealMeta.calories) || 0,
              protein: Number(mealMeta.protein) || 0,
              carbs: Number(mealMeta.carbs) || 0,
              fats: Number(mealMeta.fats) || 0,
              imagePath: photoPath,
              photoUrl: photoPath,
              loggedAt: new Date().toISOString(),
            });
          });
        }
      }

      // 5. Compute Completion Score across all merged daily components
      let score = 0;
      const hasStrengthLogged = Boolean(
        workoutData &&
          ((workoutData.muscleGroups && workoutData.muscleGroups.some((mg: any) => mg.exercises?.length > 0)) ||
            (workoutData.totalWorkoutReps && workoutData.totalWorkoutReps > 0) ||
            (workoutData.title && workoutData.title.trim().length > 0 && workoutData.totalSessionDurationMinutes > 0))
      );
      const hasCardioLogged = Boolean(
        cardioData &&
          (cardioData.distanceKm > 0 || cardioData.stairmasterFloors > 0 || cardioData.durationMinutes > 0)
      );

      if (isRestDay) {
        score += 55;
      } else {
        if (hasStrengthLogged) score += 30;
        if (hasCardioLogged) score += 25;
      }
      if (mealsData.length > 0) score += 25;
      if (yogaData) score += 15;
      if (postWorkoutPhoto) score += 15;
      if (voiceNoteUrl) score += 10;
      score = Math.min(100, score);

      const isComplete = score >= 50;

      // Update client's streak in DurableStore
      const client = DurableStore.findUserById(clientId);
      if (client) {
        const wasAlreadyComplete = existingLog?.completed === true || existingLog?.isComplete === true;
        if (isComplete && !wasAlreadyComplete) {
          const newStreak = (client.streak || 0) + 1;
          DurableStore.updateUser(clientId, { streak: newStreak });
        }
      }

      const logId = existingLog?._id || `log_${clientId}_${date}`;
      const logRecord: any = {
        _id: logId,
        clientId,
        date,
        completed: isComplete,
        notes,
        workout: workoutData,
        cardio: cardioData,
        running: cardioData,
        yoga: yogaData,
        meals: mealsData,
        postWorkoutPhoto,
        photoUrl: postWorkoutPhoto,
        voiceNoteUrl,
        audioVoiceNoteUrl: voiceNoteUrl,
        isRestDay,
        completionScore: score,
        isComplete,
        coachCheer: existingLog?.coachCheer || undefined,
        coachFeedback: existingLog?.coachFeedback || undefined,
        createdAt: existingLog?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const saved = DurableStore.createOrUpdateLog(logRecord);

      return res.status(200).json({
        success: true,
        message: 'Daily workout and nutrition log saved securely!',
        data: saved,
      });
    } catch (error: any) {
      console.error('Error saving daily log:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to save daily log',
        error: error.message,
      });
    }
  }
);

// POST /api/logs/client/:clientId/cheer - Coach sends feedback / voice memo
router.post(
  '/client/:clientId/cheer',
  upload.single('coachVoiceAudio'),
  async (req: Request, res: Response) => {
    try {
      const { clientId } = req.params;
      const { reactionEmoji, message, logId } = req.body;
      const date = getLocalYMD();

      let coachAudioUrl: string | undefined = undefined;
      if (req.file) {
        coachAudioUrl = `/uploads/audio/${req.file.filename}`;
      }

      const feedbackPayload = {
        reactionEmoji: reactionEmoji || '🔥',
        message: message || 'Great work!',
        audioUrl: coachAudioUrl,
        createdAt: new Date().toISOString(),
        cheeredAt: new Date().toISOString(),
      };

      if (logId && logId !== 'null' && logId !== 'undefined') {
        const updated = DurableStore.updateLogById(logId, {
          coachCheer: feedbackPayload,
          coachFeedback: feedbackPayload,
        } as any);
        if (updated) {
          return res.json({ success: true, message: 'Cheer sent directly to athlete!', data: updated });
        }
      }

      let log = DurableStore.findLogByClientAndDate(clientId, date);
      if (!log) {
        log = {
          _id: `log_${clientId}_${date}`,
          clientId,
          date,
          completed: false,
          meals: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          coachCheer: feedbackPayload,
          coachFeedback: feedbackPayload,
        };
        DurableStore.createOrUpdateLog(log);
      } else {
        DurableStore.updateLogById(log._id, {
          coachCheer: feedbackPayload,
          coachFeedback: feedbackPayload,
        } as any);
        log = DurableStore.findLogByClientAndDate(clientId, date);
      }

      return res.json({
        success: true,
        message: 'Cheer sent directly to athlete!',
        data: log,
      });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: error.message });
    }
  }
);

export default router;
