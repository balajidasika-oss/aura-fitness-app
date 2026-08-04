import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Camera,
  Layers,
  Zap,
} from 'lucide-react';
import type { DailyNutritionResponse, AdaptiveRecipeResponse } from '../types';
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
  const [calories, setCalories] = useState<number>(650);
  const [protein, setProtein] = useState<number>(50);
  const [carbs, setCarbs] = useState<number>(60);
  const [fats, setFats] = useState<number>(15);
  const [adaptiveData, setAdaptiveData] = useState<AdaptiveRecipeResponse | null>(null);
  const [visionLoading, setVisionLoading] = useState(false);
  const [analyzedResult, setAnalyzedResult] = useState<any>(null);

  useEffect(() => {
    loadAdaptiveRecipes();
  }, []);

  const loadAdaptiveRecipes = async () => {
    try {
      const data = await api.getAdaptiveRecipes();
      setAdaptiveData(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogManualMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim()) return;

    try {
      await api.logMeal({
        name: mealName.trim(),
        calories,
        proteinG: protein,
        carbsG: carbs,
        fatsG: fats,
        micronutrients: ['Zinc', 'Magnesium', 'B-Complex'],
      });

      if (soundEnabled) sounds.playCoinChime();
      alert(`🍽️ "${mealName}" logged to Fuel Matrix!`);
      setMealName('');
      onRefresh();
    } catch (err) {
      console.error('Failed to log meal:', err);
    }
  };

  const handleSimulateVisionScan = async () => {
    try {
      setVisionLoading(true);
      const res = await api.classifyMealImage('data:image/jpeg;base64,mock_tensor_stream', 'Organic Chicken & Rice');
      setAnalyzedResult(res);
      setMealName(res.identified_item);
      setCalories(res.macros.calories);
      setProtein(res.macros.proteinG);
      setCarbs(res.macros.carbsG);
      setFats(res.macros.fatsG);
      if (soundEnabled) sounds.playStakeDeploy();
    } catch (err) {
      console.error('Vision classification failed:', err);
    } finally {
      setVisionLoading(false);
    }
  };

  const totals = nutrition?.totals ?? { calories: 1240, proteinG: 110, carbsG: 95, fatsG: 42 };
  const targets = nutrition?.targets ?? { calories: 2500, proteinG: 180, carbsG: 240, fatsG: 65 };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl glass-panel-glow-cyan p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="rounded-md bg-emerald-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300 border border-emerald-500/40">
                PILLAR III
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase font-mono">
                Fuel Ledger Matrix & Anabolic Bio-Engine
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Targeted macronutrient density, adaptive post-workout recipes, and local ML Vision neural macro estimation.
            </p>
          </div>

          {/* Macro Progress Gauge Summary */}
          <div className="flex items-center space-x-4 rounded-xl bg-black/50 border border-white/10 p-4 shrink-0">
            <div className="flex flex-col text-right font-mono">
              <span className="text-[10px] text-slate-400 uppercase">Protein Target</span>
              <span className="text-xl font-black text-emerald-400">
                {totals.proteinG} / {targets.proteinG}g
              </span>
            </div>
            <div className="h-8 w-[1px] bg-white/10" />
            <div className="flex flex-col font-mono">
              <span className="text-[10px] text-slate-400 uppercase">Calories Burn/Intake</span>
              <span className="text-xl font-black text-cyan-400">
                {totals.calories} / {targets.calories} kcal
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Macro Telemetry Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Calories */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">ENERGY (KCAL)</span>
            <span className="text-cyan-400 font-bold">{totals.calories} / {targets.calories}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full"
              style={{ width: `${Math.min(100, (totals.calories / targets.calories) * 100)}%` }}
            />
          </div>
        </div>

        {/* Protein */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">PROTEIN (ANABOLIC)</span>
            <span className="text-emerald-400 font-bold">{totals.proteinG} / {targets.proteinG}g</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
              style={{ width: `${Math.min(100, (totals.proteinG / targets.proteinG) * 100)}%` }}
            />
          </div>
        </div>

        {/* Carbs */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">CARBS (GLYCOGEN)</span>
            <span className="text-amber-400 font-bold">{totals.carbsG} / {targets.carbsG}g</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
              style={{ width: `${Math.min(100, (totals.carbsG / targets.carbsG) * 100)}%` }}
            />
          </div>
        </div>

        {/* Fats */}
        <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">FATS (HORMONAL)</span>
            <span className="text-purple-400 font-bold">{totals.fatsG} / {targets.fatsG}g</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
              style={{ width: `${Math.min(100, (totals.fatsG / targets.fatsG) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* ML Vision Neural Food Scanner & Manual Fuel Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ML Vision Scanner Card */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 border border-white/10 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-cyan-400 mb-2">
              <Camera className="h-5 w-5" />
              <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
                ML Vision Neural Food Classifier
              </h3>
            </div>
            <p className="font-mono text-xs text-slate-400">
              Trigger local Python microservice heuristic vision model (Port 5002) for real-time macro & micronutrient breakdown.
            </p>
          </div>

          {analyzedResult && (
            <div className="rounded-xl bg-cyan-950/30 border border-cyan-500/30 p-4 space-y-2 font-mono text-xs">
              <div className="flex justify-between items-center text-cyan-300 font-bold">
                <span>{analyzedResult.identified_item}</span>
                <span className="text-[10px] bg-cyan-500/20 px-2 py-0.5 rounded">
                  {(analyzedResult.confidence * 100).toFixed(0)}% Match
                </span>
              </div>
              <div className="text-[11px] text-slate-300">
                ⚡ Anabolic Score: <span className="text-emerald-400 font-black">{analyzedResult.anabolic_score}/100</span>
              </div>
              <div className="text-[11px] text-purple-300">
                🧬 Hormonal Lift: {analyzedResult.biomarker_impact?.testosterone_boost}
              </div>
            </div>
          )}

          <button
            onClick={handleSimulateVisionScan}
            disabled={visionLoading}
            className="flex items-center justify-center space-x-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 py-3 font-mono text-xs font-bold uppercase text-cyan-300 transition-all cursor-pointer disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
            <span>{visionLoading ? 'Analyzing Tensor Embeddings...' : 'Simulate Vision Camera Scan'}</span>
          </button>
        </div>

        {/* Manual Fuel Protocol Form */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
          <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white flex items-center space-x-2">
            <Zap className="h-4 w-4 text-emerald-400" />
            <span>Log Nutrition Protocol</span>
          </h3>

          <form onSubmit={handleLogManualMeal} className="space-y-4">
            <div>
              <label className="block font-mono text-xs text-slate-300 mb-1">Meal Title / Description</label>
              <input
                type="text"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder="e.g. 250g Grass-Fed Ribeye with Raw Honey & Sweet Potato"
                className="w-full rounded-xl bg-black/40 border border-white/10 px-4 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-mono text-[10px] text-slate-400 uppercase">Calories</label>
                <input
                  type="number"
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                  className="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 font-mono text-xs text-cyan-400"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-slate-400 uppercase">Protein (g)</label>
                <input
                  type="number"
                  value={protein}
                  onChange={(e) => setProtein(Number(e.target.value))}
                  className="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 font-mono text-xs text-emerald-400"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-slate-400 uppercase">Carbs (g)</label>
                <input
                  type="number"
                  value={carbs}
                  onChange={(e) => setCarbs(Number(e.target.value))}
                  className="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 font-mono text-xs text-amber-400"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] text-slate-400 uppercase">Fats (g)</label>
                <input
                  type="number"
                  value={fats}
                  onChange={(e) => setFats(Number(e.target.value))}
                  className="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 font-mono text-xs text-purple-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 py-2.5 font-mono text-xs font-black uppercase text-white shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              Commit Meal to Ledger
            </button>
          </form>
        </div>
      </div>

      {/* Adaptive Recipe Suggestions */}
      {adaptiveData && (
        <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-white">
                Adaptive Recipes: {adaptiveData.mode}
              </h3>
            </div>
            <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300 border border-emerald-500/30">
              {adaptiveData.stateBadge}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {adaptiveData.recipes.map((r) => (
              <div key={r.id} className="rounded-xl border border-white/5 bg-black/40 p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <h4 className="font-mono text-sm font-bold text-white">{r.title}</h4>
                  <span className="font-mono text-xs text-amber-400 font-bold">{r.prepTime}</span>
                </div>

                <div className="flex space-x-3 font-mono text-xs text-slate-300">
                  <span>{r.calories} kcal</span>
                  <span>•</span>
                  <span className="text-emerald-400 font-bold">{r.protein}g Protein</span>
                  <span>•</span>
                  <span className="text-amber-400">{r.carbs}g Carbs</span>
                </div>

                <div className="rounded-lg bg-white/5 p-2.5 font-mono text-[11px] text-cyan-300 border border-white/5 flex items-center space-x-2">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <span>{r.biomarkerHighlight}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
