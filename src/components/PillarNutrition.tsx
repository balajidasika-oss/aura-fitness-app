import React, { useState } from 'react';
import {
  Utensils,
  Camera,
  Plus,
  Flame
} from 'lucide-react';
import type { DailyNutritionResponse } from '../types';
import { api } from '../services/api';
import { sounds } from '../utils/audio';

interface PillarNutritionProps {
  nutrition: DailyNutritionResponse | null;
  onRefresh: () => void;
  soundEnabled: boolean;
}

export const PillarNutrition: React.FC<PillarNutritionProps> = ({
  nutrition,
  onRefresh,
  soundEnabled,
}) => {
  const [mealName, setMealName] = useState('');
  const [protein, setProtein] = useState<number>(45);
  const [carbs, setCarbs] = useState<number>(60);
  const [fats, setFats] = useState<number>(18);
  const [calories, setCalories] = useState<number>(580);
  const [submitting, setSubmitting] = useState(false);
  const [simulatingAiVision, setSimulatingAiVision] = useState(false);

  const handleLogMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;

    try {
      setSubmitting(true);
      await api.logMeal({
        name: mealName.trim(),
        proteinG: protein,
        carbsG: carbs,
        fatsG: fats,
        calories: calories,
        source: 'manual',
      });

      if (soundEnabled) sounds.playCoinChime();
      setMealName('');
      onRefresh();
    } catch (err) {
      console.error('Failed to log meal:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateVisionScan = () => {
    setSimulatingAiVision(true);
    setTimeout(async () => {
      setSimulatingAiVision(false);
      setMealName('Grilled Salmon Bowl with Avocado & Quinoa');
      setProtein(48);
      setCarbs(52);
      setFats(22);
      setCalories(600);
      if (soundEnabled) sounds.playStakeDeploy();
    }, 1200);
  };

  const targetProtein = 180;
  const targetCalories = 2600;

  const currentProtein = nutrition?.totals.proteinG ?? 135;
  const currentCalories = nutrition?.totals.calories ?? 1950;
  const currentCarbs = nutrition?.totals.carbsG ?? 180;
  const currentFats = nutrition?.totals.fatsG ?? 62;

  const proteinProgress = Math.min(100, Math.round((currentProtein / targetProtein) * 100));
  const caloriesProgress = Math.min(100, Math.round((currentCalories / targetCalories) * 100));

  const quickPresets = [
    { label: 'Whey Protein Shake', p: 30, c: 5, f: 2, cal: 160 },
    { label: '4 Whole Eggs + Sourdough', p: 28, c: 35, f: 20, cal: 440 },
    { label: 'Chicken Breast + Rice Bowl', p: 55, c: 70, f: 10, cal: 590 },
    { label: 'Greek Yogurt + Berries + Honey', p: 25, c: 30, f: 4, cal: 260 },
  ];

  const applyPreset = (preset: typeof quickPresets[0]) => {
    setMealName(preset.label);
    setProtein(preset.p);
    setCarbs(preset.c);
    setFats(preset.f);
    setCalories(preset.cal);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto">
      {/* Hero: Anabolic Fuel Reactor */}
      <div className="glass-card-glow-emerald rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center space-x-2 rounded-full bg-emerald-500/10 px-3 py-1 border border-emerald-500/20 mb-2">
              <Utensils className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-xs font-semibold tracking-wide text-emerald-300 uppercase">
                ANABOLIC FUEL & METABOLIC COMPLIANCE
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Nutritional Precision Engine
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Strict macronutrient telemetry, bio-available amino acid tracking, and vision-based calorie scanning.
            </p>
          </div>

          {/* Quick AI Vision Trigger */}
          <button
            onClick={handleSimulateVisionScan}
            disabled={simulatingAiVision}
            className="flex items-center space-x-2 rounded-2xl bg-black/40 hover:bg-emerald-500/20 px-5 py-4 border border-white/10 hover:border-emerald-500/40 transition-all cursor-pointer shrink-0"
          >
            <Camera className={`h-5 w-5 ${simulatingAiVision ? 'text-emerald-400 animate-spin' : 'text-slate-300'}`} />
            <div className="text-left">
              <div className="text-xs font-bold text-white">AI Vision Scanner</div>
              <div className="text-[10px] text-slate-400">
                {simulatingAiVision ? 'Deconstructing Macros...' : 'Simulate Camera Intake'}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Primary Target Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Protein Target Bar */}
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="space-y-0.5">
              <div className="text-xs text-slate-400 font-semibold uppercase">Daily Protein Synthesis</div>
              <div className="text-2xl font-black text-white font-mono">
                {currentProtein} <span className="text-xs text-slate-400 font-normal">/ {targetProtein}g</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/20">
              {proteinProgress}% Target
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
              style={{ width: `${proteinProgress}%` }}
            />
          </div>

          <div className="text-xs text-slate-400 flex items-center justify-between font-mono">
            <span>Remaining: {Math.max(0, targetProtein - currentProtein)}g</span>
            <span className="text-emerald-400">Optimal MPS Achieved</span>
          </div>
        </div>

        {/* Calories Bar */}
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="space-y-0.5">
              <div className="text-xs text-slate-400 font-semibold uppercase">Total Energy Flux</div>
              <div className="text-2xl font-black text-white font-mono">
                {currentCalories} <span className="text-xs text-slate-400 font-normal">/ {targetCalories} kcal</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20">
              {caloriesProgress}% Budget
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all duration-500"
              style={{ width: `${caloriesProgress}%` }}
            />
          </div>

          <div className="text-xs text-slate-400 flex items-center justify-between font-mono">
            <span>Carbs: {currentCarbs}g • Fats: {currentFats}g</span>
            <span className="text-cyan-400">Lean Mass Protocol</span>
          </div>
        </div>
      </div>

      {/* Meal Ingestion Chamber */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <Plus className="h-5 w-5 text-emerald-400" />
              <span>Ingest Nutritional Fuel</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Rapid manual intake or 1-tap macro presets.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-2">
            {quickPresets.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-xl bg-white/5 hover:bg-emerald-500/20 px-3 py-1.5 text-xs text-slate-300 hover:text-emerald-300 border border-white/10 hover:border-emerald-500/40 transition-all font-mono cursor-pointer"
              >
                + {p.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleLogMeal} className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Meal Name</label>
            <input
              type="text"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="e.g. Grass-fed Sirloin Steak with Roasted Sweet Potato"
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Protein (g)</label>
            <input
              type="number"
              value={protein}
              onChange={(e) => setProtein(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-emerald-400 focus:border-emerald-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Carbs (g)</label>
            <input
              type="number"
              value={carbs}
              onChange={(e) => setCarbs(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-cyan-400 focus:border-cyan-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Fats (g)</label>
            <input
              type="number"
              value={fats}
              onChange={(e) => setFats(Number(e.target.value))}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-amber-400 focus:border-amber-400 focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Calories</label>
            <div className="flex space-x-2">
              <input
                type="number"
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value))}
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-sm font-mono text-white focus:border-emerald-400 focus:outline-none"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-xs font-black uppercase text-white shadow-md hover:from-emerald-400 hover:to-teal-500 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {submitting ? 'Logging...' : 'Log'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Logged Meals Ledger */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white flex items-center space-x-2">
          <Flame className="h-4 w-4 text-emerald-400" />
          <span>Today's Logged Fuel Breakdown</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-card p-4 rounded-2xl space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                  Meal 1 • 08:30 AM
                </span>
                <h4 className="text-sm font-bold text-white mt-1">4 Pasture Eggs & Avocado Sourdough</h4>
              </div>
              <span className="font-mono text-xs font-bold text-slate-300">520 kcal</span>
            </div>
            <div className="text-xs font-mono text-slate-400 flex items-center space-x-3 pt-1 border-t border-white/5">
              <span>32g P</span>
              <span>•</span>
              <span>42g C</span>
              <span>•</span>
              <span>22g F</span>
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded">
                  Meal 2 • 01:15 PM
                </span>
                <h4 className="text-sm font-bold text-white mt-1">Grilled Chicken Breast & Jasmine Rice</h4>
              </div>
              <span className="font-mono text-xs font-bold text-slate-300">680 kcal</span>
            </div>
            <div className="text-xs font-mono text-slate-400 flex items-center space-x-3 pt-1 border-t border-white/5">
              <span>58g P</span>
              <span>•</span>
              <span>75g C</span>
              <span>•</span>
              <span>12g F</span>
            </div>
          </div>

          <div className="glass-card p-4 rounded-2xl space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                  Meal 3 • 05:00 PM
                </span>
                <h4 className="text-sm font-bold text-white mt-1">Grass-Fed Whey Isolate & Blueberries</h4>
              </div>
              <span className="font-mono text-xs font-bold text-slate-300">240 kcal</span>
            </div>
            <div className="text-xs font-mono text-slate-400 flex items-center space-x-3 pt-1 border-t border-white/5">
              <span>45g P</span>
              <span>•</span>
              <span>14g C</span>
              <span>•</span>
              <span>2g F</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
