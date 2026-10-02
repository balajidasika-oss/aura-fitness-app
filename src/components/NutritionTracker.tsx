import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiRequestError } from '../services/api';
import type { DailyFoodLog, FoodSearchResult, NutritionGoal, NutritionMeal } from '../services/api';
import { getErrorMessage } from '../utils/errors';
import { hasCompleteFoodNutrition, scaleFoodMacros } from '../utils/nutrition';
import type { CompleteFoodSearchResult } from '../utils/nutrition';

const emptyGoals: NutritionGoal = { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 };

function today(): string {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function NutritionTracker() {
  const [date, setDate] = useState(today);
  const [daily, setDaily] = useState<DailyFoodLog | null>(null);
  const [goals, setGoals] = useState<NutritionGoal | null>(null);
  const [history, setHistory] = useState<DailyFoodLog[]>([]);
  const [query, setQuery] = useState('');
  const [foods, setFoods] = useState<FoodSearchResult[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedFood, setSelectedFood] = useState<CompleteFoodSearchResult | null>(null);
  const [servings, setServings] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [savingMeal, setSavingMeal] = useState(false);
  const savingMealRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingGoals, setEditingGoals] = useState<NutritionGoal | null>(null);
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('snack');
  const initialDate = useRef(date);

  const loadDay = useCallback(async (selectedDate: string) => {
    setLoading(true);
    setError(null);
    let loadError: unknown;
    try {
      const day = await api.getDailyFoodLog(selectedDate);
      setDaily(day);
    } catch (requestError) {
      setDaily(null);
      loadError = requestError;
    }
    try {
      const target = await api.getNutritionGoals();
      setGoals(target);
      setEditingGoals(target);
    } catch (requestError) {
      setGoals(null);
      if (requestError instanceof ApiRequestError && requestError.status === 404) {
        setEditingGoals((current) => current ?? emptyGoals);
      } else {
        loadError ??= requestError;
      }
    }
    if (loadError) setError(getErrorMessage(loadError));
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadDay(initialDate.current), 0);
    return () => window.clearTimeout(timer);
  }, [loadDay]);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) {
      setError('Enter a food to search.');
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const results = await api.searchFoods(query.trim());
      setFoods(results.filter((food) => food.provider === 'usda'));
    } catch (requestError) {
      setFoods([]);
      setError(`USDA food search unavailable: ${getErrorMessage(requestError)}`);
    } finally {
      setSearching(false);
    }
  }

  async function logFood(food: FoodSearchResult) {
    if (savingMealRef.current || !idempotencyKey) return;
    savingMealRef.current = true;
    setSavingMeal(true);
    setError(null);
    setNotice(null);
    try {
      const savedMeal = await api.logFoodMeal({
        foodId: String(food.id),
        description: food.description,
        servings,
        mealType,
        eatenAt: new Date().toISOString(),
      }, idempotencyKey);
      if (!savedMeal.id || savedMeal.foodId !== String(food.id)) {
        throw new Error('Meal response did not confirm a persisted food log.');
      }
      setNotice('Meal saved.');
      setSelectedFood(null);
      setIdempotencyKey(null);
      await loadDay(date);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      savingMealRef.current = false;
      setSavingMeal(false);
    }
  }

  async function changeServings(meal: NutritionMeal, nextServings: number) {
    setError(null);
    try {
      await api.updateFoodMeal(meal.id, { servings: nextServings });
      await loadDay(date);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function changeMealType(meal: NutritionMeal, nextMealType: NutritionMeal['mealType']) {
    setError(null);
    try {
      await api.updateFoodMeal(meal.id, { mealType: nextMealType });
      await loadDay(date);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function removeMeal(mealId: string) {
    setError(null);
    try {
      await api.deleteFoodMeal(mealId);
      await loadDay(date);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function saveGoals(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingGoals) return;
    setError(null);
    try {
      setGoals(await api.updateNutritionGoals(editingGoals));
      setNotice('Nutrition goals saved.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function loadHistory() {
    setHistoryLoading(true);
    setError(null);
    try {
      setHistory(await api.getNutritionHistory());
      setHistoryLoaded(true);
    } catch (requestError) {
      setHistoryLoaded(false);
      setHistory([]);
      setError(getErrorMessage(requestError));
    } finally {
      setHistoryLoading(false);
    }
  }

  const preview = selectedFood && Number.isFinite(servings) && servings > 0
    ? scaleFoodMacros(selectedFood, servings)
    : null;

  return (
    <section className="mx-auto max-w-6xl space-y-6" aria-labelledby="nutrition-heading">
      <header>
        <h1 id="nutrition-heading" className="text-2xl font-black text-white">Food and nutrition</h1>
        <p className="mt-1 text-sm text-slate-300">USDA food search, serving-scaled logging, daily totals, goals, and history.</p>
      </header>
      {error && <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4 text-sm text-emerald-200">{notice}</div>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">Date
          <input type="date" value={date} onChange={(event) => { setDate(event.target.value); void loadDay(event.target.value); }} className="mt-1 block rounded-lg border border-white/15 bg-slate-950 px-3 py-2" />
        </label>
        <button disabled={historyLoading} onClick={() => void loadHistory()} className="rounded-lg bg-white/10 px-4 py-2 text-sm disabled:opacity-50">{historyLoading ? 'Loading history…' : 'Load history'}</button>
        <button onClick={() => void loadDay(date)} className="rounded-lg bg-white/10 px-4 py-2 text-sm">Refresh day</button>
      </div>
      {loading ? <p role="status">Loading nutrition data…</p> : daily ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(['calories', 'proteinG', 'carbsG', 'fatsG'] as const).map((key) => (
            <article key={key} className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
              <h2 className="text-sm text-slate-300">{key}</h2>
              <p className="mt-2 text-xl font-bold">
                {daily.totals[key]}
                {goals ? ` / ${goals[key]}` : ' consumed · target not set'}
              </p>
            </article>
          ))}
        </div>
      ) : null}
      <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-5">
        <h2 className="text-lg font-bold">Search USDA foods</h2>
        <form onSubmit={(event) => void search(event)} className="mt-3 flex gap-2">
          <input value={query} onChange={(event) => setQuery(event.target.value)} required aria-label="Search foods" className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2" placeholder="Search foods" />
          <button disabled={searching} className="rounded-lg bg-emerald-500/20 px-4 py-2 disabled:opacity-50">{searching ? 'Searching…' : 'Search'}</button>
        </form>
        {searching && <p role="status" className="mt-3">Searching USDA foods…</p>}
        {!searching && query && foods.length === 0 && !error && <p className="mt-3 text-sm text-slate-300">No USDA food results found.</p>}
        <ul className="mt-3 space-y-2">
          {foods.map((food) => (
            <li key={food.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 p-3">
              <span>{food.description} · {food.calories === null ? 'calories unavailable' : `${food.calories} kcal / ${food.servingSize ?? 'unknown'} ${food.servingSizeUnit ?? ''}`}</span>
              <button
                disabled={!hasCompleteFoodNutrition(food)}
                onClick={() => {
                  if (hasCompleteFoodNutrition(food)) {
                    setSelectedFood(food);
                    setServings(1);
                    setIdempotencyKey(crypto.randomUUID());
                  }
                }}
                className="rounded-lg bg-emerald-500/20 px-3 py-2 text-sm disabled:opacity-50"
              >
                {hasCompleteFoodNutrition(food) ? 'Log' : 'Nutrition or serving basis unavailable'}
              </button>
            </li>
          ))}
        </ul>
      </section>
      {selectedFood && (
        <div role="dialog" aria-modal="true" aria-labelledby="log-food-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <section className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-950 p-6">
            <h2 id="log-food-title" className="text-lg font-bold">{selectedFood.description}</h2>
            <label className="mt-4 block text-sm">Servings
              <span className="ml-1 text-slate-400">({selectedFood.servingSize} {selectedFood.servingSizeUnit} per serving)</span>
              <input type="number" min="0.1" step="0.1" value={servings} onChange={(event) => setServings(Number(event.target.value))} className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2" />
            </label>
            <label className="mt-3 block text-sm">Meal type
              <select value={mealType} onChange={(event) => setMealType(event.target.value as typeof mealType)} className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2">
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </label>
            {preview
              ? <p className="mt-3 text-sm">Scaled: {preview.calories} kcal · {preview.proteinG}g protein · {preview.carbsG}g carbs · {preview.fatsG}g fat</p>
              : <p role="alert" className="mt-3 text-sm text-rose-200">Enter a positive serving amount.</p>}
            <div className="mt-5 flex gap-2">
              <button onClick={() => void logFood(selectedFood)} disabled={!preview || savingMeal} className="rounded-lg bg-emerald-500/20 px-4 py-2 disabled:opacity-50">{savingMeal ? 'Saving…' : 'Save meal'}</button>
              <button onClick={() => { setSelectedFood(null); setIdempotencyKey(null); }} disabled={savingMeal} className="rounded-lg bg-white/10 px-4 py-2">Cancel</button>
            </div>
          </section>
        </div>
      )}
      <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-5">
        <h2 className="text-lg font-bold">Meals for {date}</h2>
        {daily?.meals.length === 0 && <p className="mt-2 text-sm text-slate-300">No meals logged for this date.</p>}
        <ul className="mt-3 space-y-2">
          {daily?.meals.map((meal) => (
            <li key={meal.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 p-3">
              <span>{meal.description} · {meal.mealType} · {meal.servings} × {meal.calories} kcal/serving = {meal.calories * meal.servings} kcal</span>
              <div className="flex gap-2">
                <label className="flex items-center gap-2 text-sm">
                  Servings
                  <input
                    key={`${meal.id}:${meal.servings}`}
                    aria-label={`Servings for ${meal.description}`}
                    type="number"
                    min="0.1"
                    step="0.1"
                    defaultValue={meal.servings}
                    onBlur={(event) => {
                      const nextServings = Number(event.currentTarget.value);
                      if (Number.isFinite(nextServings) && nextServings > 0 && nextServings !== meal.servings) {
                        void changeServings(meal, nextServings);
                      } else if (!Number.isFinite(nextServings) || nextServings <= 0) {
                        event.currentTarget.value = String(meal.servings);
                      }
                    }}
                    className="w-20 rounded border border-white/15 bg-black/40 px-2 py-1"
                  />
                </label>
                <select aria-label={`Meal type for ${meal.description}`} value={meal.mealType} onChange={(event) => void changeMealType(meal, event.target.value as typeof mealType)} className="rounded bg-slate-950 px-2 py-1">
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>
                <button onClick={() => void removeMeal(meal.id)} className="rounded bg-rose-500/10 px-2 py-1 text-rose-200">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {editingGoals && (
        <form onSubmit={(event) => void saveGoals(event)} className="rounded-2xl border border-white/10 bg-slate-950/60 p-5">
          <h2 className="text-lg font-bold">{goals ? 'Daily goals' : 'Set daily goals'}</h2>
          {!goals && <p className="mt-1 text-sm text-slate-300">Choose your own targets to see progress. No target is assumed.</p>}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(['calories', 'proteinG', 'carbsG', 'fatsG'] as const).map((key) => (
              <label key={key} className="text-sm">{key}
                <input type="number" min="0" value={editingGoals[key]} onChange={(event) => setEditingGoals({ ...editingGoals, [key]: Number(event.target.value) })} className="mt-1 block w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2" />
              </label>
            ))}
          </div>
          <button className="mt-4 rounded-lg bg-emerald-500/20 px-4 py-2">Save goals</button>
        </form>
      )}
      {history.length > 0 && (
        <section>
          <h2 className="text-lg font-bold">Nutrition history</h2>
          <ul className="mt-2 space-y-2">{history.map((day) => {
            return (
              <li key={day.date} className="rounded-lg border border-white/10 p-3">
                <details>
                  <summary className="cursor-pointer">{day.date} · {day.totals.calories} kcal · {day.meals.length} meals</summary>
                  <ul className="mt-2 space-y-1">{day.meals.map((meal) => <li key={meal.id} className="text-sm text-slate-300">{meal.description} · {meal.mealType} · {meal.servings} × {meal.calories} kcal/serving</li>)}</ul>
                </details>
              </li>
            );
          })}</ul>
        </section>
      )}
      {historyLoaded && history.length === 0 && <p className="text-sm text-slate-300">No nutrition history is available yet.</p>}
    </section>
  );
}
