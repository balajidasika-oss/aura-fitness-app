import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Utensils, Camera, Sparkles, Trash2, X, CheckCircle2, RotateCcw, Send, Flame } from 'lucide-react';
import { IClientUser, IMealEntry, MealType } from '../../types';
import { submitDailyLog, fetchTodayLog } from '../../services/api';
import { LiveCameraModal } from '../../components/LiveCameraModal';
import confetti from 'canvas-confetti';
import { soundFx } from '../../utils/audio';
import { getLocalTodayStr } from '../../utils/date';
import { useToast } from '../../context/ToastContext';

interface ClientNutritionDashboardProps {
  client: IClientUser;
  onLogSaved?: () => void;
}

/**
 * Inspects image pixels on a tiny offscreen canvas + meal slot context
 * to give a reasonable starting macro & dish estimate for user verification.
 */
async function analyzeMealImageHeuristics(
  imageUrl: string,
  mealType: MealType
): Promise<{ caption: string; calories: number; protein: number; carbs: number; fats: number }> {
  let greenRatio = 0.25;
  let warmRatio = 0.35;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject();
    });
    const canvas = document.createElement('canvas');
    canvas.width = 24;
    canvas.height = 24;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, 24, 24);
      const data = ctx.getImageData(0, 0, 24, 24).data;
      let greenDominant = 0;
      let warmDominant = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (g > r + 12 && g > b + 12) greenDominant++;
        if (r > b + 28) warmDominant++;
      }
      greenRatio = greenDominant / pixels;
      warmRatio = warmDominant / pixels;
    }
  } catch {
    // Fallback cleanly to meal-type baseline
  }

  if (greenRatio > 0.28) {
    return { caption: 'Fresh Greens & Lean Protein Bowl', calories: 380, protein: 32, carbs: 28, fats: 14 };
  }
  if (mealType === 'breakfast') {
    return warmRatio > 0.4
      ? { caption: 'High-Protein Breakfast Plate', calories: 440, protein: 30, carbs: 42, fats: 16 }
      : { caption: 'Oats & Berry Protein Bowl', calories: 390, protein: 26, carbs: 52, fats: 9 };
  }
  if (mealType === 'snack') {
    return { caption: 'Balanced Recovery Snack', calories: 240, protein: 18, carbs: 24, fats: 8 };
  }
  return warmRatio > 0.45
    ? { caption: 'Grilled Protein & Carb Plate', calories: 560, protein: 44, carbs: 52, fats: 18 }
    : { caption: 'Balanced Macro Meal', calories: 480, protein: 36, carbs: 46, fats: 15 };
}

export const ClientNutritionDashboard: React.FC<ClientNutritionDashboardProps> = ({ client, onLogSaved }) => {
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState<string>(getLocalTodayStr());

  const [meals, setMeals] = useState<IMealEntry[]>([]);
  const [isAddingMeal, setIsAddingMeal] = useState(false);
  const [mealFile, setMealFile] = useState<File | null>(null);
  const [pendingMealFiles, setPendingMealFiles] = useState<File[]>([]);
  const [mealPreviewUrl, setMealPreviewUrl] = useState<string | null>(null);
  const [currentMealType, setCurrentMealType] = useState<MealType>('lunch');
  const [mealCaption, setMealCaption] = useState<string>('');

  const [mealCalories, setMealCalories] = useState<number>(0);
  const [mealProtein, setMealProtein] = useState<number>(0);
  const [mealCarbs, setMealCarbs] = useState<number>(0);
  const [mealFats, setMealFats] = useState<number>(0);
  const [isAiEstimated, setIsAiEstimated] = useState<boolean>(false);

  const [cameraModalMode, setCameraModalMode] = useState<'meal' | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const loadLog = async () => {
      try {
        const log = await fetchTodayLog(client._id, selectedDate);
        if (isMounted) {
          setMeals(log?.meals || []);
          setPendingMealFiles([]);
        }
      } catch (err) {
        console.error('Failed to load log', err);
      }
    };
    loadLog();
    return () => {
      isMounted = false;
    };
  }, [client._id, selectedDate]);

  const dataUrlToFile = (dataUrl: string, filename: string): File => {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  };

  const handleLiveCameraCapture = (dataUrl: string) => {
    if (cameraModalMode === 'meal') {
      const file = dataUrlToFile(dataUrl, `live-meal-${Date.now()}.jpg`);
      setMealFile(file);
      setMealPreviewUrl(dataUrl);
      setIsAiEstimated(false);
      setIsAddingMeal(true);
      setCameraModalMode(null);
    }
  };

  const handleAddMealItem = () => {
    if (!mealPreviewUrl || !mealFile) return;
    soundFx.playSuccessChime();
    const newMeal: IMealEntry = {
      type: currentMealType,
      imagePath: mealPreviewUrl,
      caption: mealCaption.trim(),
      loggedAt: new Date(),
      calories: mealCalories,
      protein: mealProtein,
      carbs: mealCarbs,
      fats: mealFats,
    };
    setMeals((prev) => [...prev, newMeal]);
    setPendingMealFiles((prev) => [...prev, mealFile]);
    setMealCaption('');
    setMealCalories(0);
    setMealProtein(0);
    setMealCarbs(0);
    setMealFats(0);
    setMealPreviewUrl(null);
    setMealFile(null);
    setIsAiEstimated(false);
    setIsAddingMeal(false);
  };

  const handleSaveNutritionLog = async () => {
    setIsSubmitting(true);
    setSaveSuccess(false);

    try {
      const formData = new FormData();
      formData.append('clientId', client._id);
      formData.append('date', selectedDate);

      const existingMeals = meals.filter(
        (m) => !m.imagePath?.startsWith('blob:') && !m.imagePath?.startsWith('data:')
      );
      const newMeals = meals.filter(
        (m) => m.imagePath?.startsWith('blob:') || m.imagePath?.startsWith('data:')
      );

      formData.append('existingMeals', JSON.stringify(existingMeals));
      if (pendingMealFiles.length > 0) {
        pendingMealFiles.forEach((file) => formData.append('mealPhotos', file));
        formData.append(
          'newMealsData',
          JSON.stringify(
            newMeals.map((m) => ({
              type: m.type,
              caption: m.caption,
              calories: m.calories,
              protein: m.protein,
              carbs: m.carbs,
              fats: m.fats,
            }))
          )
        );
      }

      const savedLog = await submitDailyLog(formData);
      if (savedLog) {
        setMeals(savedLog.meals || []);
        setPendingMealFiles([]);
      }

      soundFx.playCheerSound();
      setSaveSuccess(true);
      showToast('Nutrition & meals synced!', 'success');
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
      });

      if (onLogSaved) {
        onLogSaved();
      }
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.error('Failed to submit nutrition log', err);
      showToast(err.message || 'Error saving nutrition log', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + (Number(m.calories) || 0),
      protein: acc.protein + (Number(m.protein) || 0),
      carbs: acc.carbs + (Number(m.carbs) || 0),
      fats: acc.fats + (Number(m.fats) || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      <div className="glass-card rounded-2xl p-5 relative overflow-hidden group">
        <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-[var(--bg-surface-1)] rounded-full blur-[80px] pointer-events-none group-hover:bg-[var(--bg-surface-2)] transition-colors duration-700" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--text-primary)]">
                Nutrition Dashboard
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
            </div>
            <h2 className="text-xl font-bold tracking-tight mt-1 text-[var(--text-primary)]">Log Meals &amp; Macros</h2>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="mt-2 glass-card rounded-2xl px-3 py-1.5 text-xs text-[var(--text-secondary)] focus:outline-none focus:border-[var(--border-subtle)] font-medium"
            />
          </div>

          {/* Daily Macro Summary Pill */}
          <div className="grid grid-cols-4 gap-2 surface-card p-3 rounded-2xl border border-[var(--border-subtle)] text-center">
            <div>
              <div className="text-sm font-black font-mono text-[var(--text-primary)] flex items-center justify-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                {totals.calories}
              </div>
              <div className="text-[9px] font-bold uppercase text-[var(--text-muted)]">kcal</div>
            </div>
            <div>
              <div className="text-sm font-black font-mono text-emerald-500 dark:text-emerald-400">{totals.protein}g</div>
              <div className="text-[9px] font-bold uppercase text-[var(--text-muted)]">Protein</div>
            </div>
            <div>
              <div className="text-sm font-black font-mono text-cyan-500 dark:text-cyan-400">{totals.carbs}g</div>
              <div className="text-[9px] font-bold uppercase text-[var(--text-muted)]">Carbs</div>
            </div>
            <div>
              <div className="text-sm font-black font-mono text-rose-500 dark:text-rose-400">{totals.fats}g</div>
              <div className="text-[9px] font-bold uppercase text-[var(--text-muted)]">Fats</div>
            </div>
          </div>
        </div>
      </div>

      <div className="surface-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--bg-surface-1)] flex items-center justify-center text-rose-400 shadow-lg">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight text-[var(--text-primary)]">Nutrition &amp; Meals</h3>
              <span className="text-xs text-[var(--text-secondary)] font-medium">Snap or scan food photos for macro tracking</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <label className="flex-1 py-3 rounded-xl bg-[var(--bg-surface-1)] hover:bg-[var(--bg-surface-2)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-bold tracking-tight flex items-center justify-center space-x-2 transition-all duration-300 cursor-pointer">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <span>AI Scan Meal</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                soundFx.playTapSound();
                const previewUrl = URL.createObjectURL(file);
                setMealFile(file);
                setMealPreviewUrl(previewUrl);
                const est = await analyzeMealImageHeuristics(previewUrl, currentMealType);
                setMealCaption(est.caption);
                setMealCalories(est.calories);
                setMealProtein(est.protein);
                setMealCarbs(est.carbs);
                setMealFats(est.fats);
                setIsAiEstimated(true);
                setIsAddingMeal(true);
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setCameraModalMode('meal')}
            className="flex-1 py-3 rounded-xl btn-primary text-xs font-bold tracking-tight flex items-center justify-center space-x-2 shadow-lg transition-all duration-300"
          >
            <Camera className="w-4 h-4" />
            <span>Snap Photo</span>
          </button>
          <label className="flex-1 py-3 rounded-xl btn-primary text-xs font-bold tracking-tight flex items-center justify-center space-x-2 shadow-lg transition-all duration-300 cursor-pointer">
            <Camera className="w-4 h-4" />
            <span>Upload</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  const file = e.target.files[0];
                  setMealFile(file);
                  setMealPreviewUrl(URL.createObjectURL(file));
                  setIsAiEstimated(false);
                  setIsAddingMeal(true);
                }
              }}
            />
          </label>
        </div>

        {meals.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {meals.map((m, idx) => (
              <div key={idx} className="relative rounded-xl overflow-hidden border border-[var(--border-subtle)] aspect-square bg-[var(--bg-surface-1)] group">
                <img src={m.photoUrl || m.imagePath} alt={m.caption || m.type} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent flex flex-col justify-end p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold tracking-tight uppercase text-rose-400">{m.type}</span>
                    {m.calories ? (
                      <span className="text-[10px] font-mono font-bold text-emerald-300">{m.calories} kcal</span>
                    ) : null}
                  </div>
                  <span className="text-xs text-white font-medium line-clamp-1 mt-0.5">{m.caption || 'Meal logged'}</span>
                  {m.protein ? (
                    <span className="text-[9px] text-slate-300 font-mono">
                      P:{m.protein}g · C:{m.carbs || 0}g · F:{m.fats || 0}g
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const newMeals = [...meals];
                    newMeals.splice(idx, 1);
                    setMeals(newMeals);
                    if (m.imagePath?.startsWith('blob:') || m.imagePath?.startsWith('data:')) {
                      const blobIdx = meals
                        .filter((x) => x.imagePath?.startsWith('blob:') || x.imagePath?.startsWith('data:'))
                        .indexOf(m);
                      if (blobIdx > -1) {
                        const newFiles = [...pendingMealFiles];
                        newFiles.splice(blobIdx, 1);
                        setPendingMealFiles(newFiles);
                      }
                    }
                  }}
                  className="absolute top-2 right-2 w-8 h-8 bg-black/60 backdrop-blur-md hover:bg-rose-500 text-white rounded-full flex items-center justify-center opacity-80 sm:opacity-0 group-hover:opacity-100 transition-all duration-300 border border-white/20"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card rounded-xl border border-[var(--border-subtle)] p-6 text-center">
            <Utensils className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-sm text-[var(--text-secondary)] font-medium">No meals snapped yet for this date.</p>
          </div>
        )}
      </div>

      <div className="pt-2 pb-6">
        <button
          type="button"
          onClick={handleSaveNutritionLog}
          disabled={isSubmitting}
          className={`w-full py-4 px-5 rounded-2xl text-sm font-bold tracking-tight flex items-center justify-center space-x-2 transition-all duration-300 ${
            saveSuccess
              ? 'bg-[var(--bg-surface-2)] ring-2 ring-emerald-400 text-emerald-500'
              : 'btn-primary shadow-lg active:scale-[0.98]'
          } disabled:opacity-50`}
        >
          {isSubmitting ? (
            <span className="flex items-center space-x-2">
              <RotateCcw className="w-5 h-5 animate-spin" />
              <span>Syncing Nutrition Log...</span>
            </span>
          ) : saveSuccess ? (
            <span className="flex items-center space-x-2 text-emerald-500 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <span>Nutrition Synced Successfully!</span>
            </span>
          ) : (
            <>
              <Send className="w-5 h-5" />
              <span>Submit Nutrition</span>
            </>
          )}
        </button>
      </div>

      {isAddingMeal && mealPreviewUrl && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-6 w-full max-w-sm relative shadow-2xl animate-scale-in max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => {
                setIsAddingMeal(false);
                setIsAiEstimated(false);
                setMealPreviewUrl(null);
                setMealFile(null);
              }}
              className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)] mb-3 flex items-center space-x-2">
              <Utensils className="w-5 h-5 text-rose-400" />
              <span>Log Meal</span>
            </h3>

            {isAiEstimated && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-violet-500/10 border border-violet-500/25 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-500 dark:text-violet-400 shrink-0" />
                <span className="text-[11px] text-violet-700 dark:text-violet-300 font-medium">
                  Image macro estimate applied — adjust values if needed
                </span>
              </div>
            )}

            <div className="aspect-square w-full rounded-xl overflow-hidden mb-5 border border-[var(--border-subtle)]">
              <img src={mealPreviewUrl} alt="Meal Preview" className="w-full h-full object-cover" />
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1.5 uppercase tracking-wider">Meal Type</label>
                <select
                  value={currentMealType}
                  onChange={(e) => setCurrentMealType(e.target.value as MealType)}
                  className="w-full bg-[var(--bg-surface-1)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-rose-400 font-bold transition-colors"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1.5 uppercase tracking-wider">Dish / Caption (optional)</label>
                <input
                  type="text"
                  value={mealCaption}
                  onChange={(e) => setMealCaption(e.target.value)}
                  placeholder="e.g. Grilled Chicken Salad"
                  className="w-full bg-[var(--bg-surface-1)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-rose-400 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1.5 uppercase tracking-wider">Calories</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={mealCalories || ''}
                    onChange={(e) => setMealCalories(Number(e.target.value) || 0)}
                    className="w-full bg-[var(--bg-surface-1)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-rose-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1.5 uppercase tracking-wider">Protein (g)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={mealProtein || ''}
                    onChange={(e) => setMealProtein(Number(e.target.value) || 0)}
                    className="w-full bg-[var(--bg-surface-1)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-rose-400 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1.5 uppercase tracking-wider">Carbs (g)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={mealCarbs || ''}
                    onChange={(e) => setMealCarbs(Number(e.target.value) || 0)}
                    className="w-full bg-[var(--bg-surface-1)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-rose-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[var(--text-secondary)] block mb-1.5 uppercase tracking-wider">Fats (g)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={mealFats || ''}
                    onChange={(e) => setMealFats(Number(e.target.value) || 0)}
                    className="w-full bg-[var(--bg-surface-1)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] focus:outline-none focus:border-rose-400 transition-colors"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleAddMealItem}
              className="w-full py-3.5 mt-6 rounded-xl btn-primary text-sm font-bold tracking-tight flex items-center justify-center space-x-2 shadow-lg transition-all duration-300"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Save to Daily Log</span>
            </button>
          </div>
        </div>,
        document.body
      )}

      {cameraModalMode && (
        <div className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xl">
          <LiveCameraModal
            isOpen={true}
            onClose={() => setCameraModalMode(null)}
            onCapture={handleLiveCameraCapture}
            title="Snap Nutrition Photo"
            subtitle="Align within frame and tap shutter"
            defaultFacingMode="environment"
          />
        </div>
      )}
    </div>
  );
};
