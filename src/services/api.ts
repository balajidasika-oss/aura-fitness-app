import type {
  Task,
  DopamineWalletState,
  Workout,
  WorkoutStateResponse,
  DailyNutritionResponse,
  MealLog,
  AdaptiveRecipeResponse,
  FinanceTransaction,
  FinancialRunwayResponse,
  FinancialCockpitResponse,
  ImpulseVaultItem,
  FinanceOverview,
  StrategicGoal,
  BiomarkerLog,
  BiologicalStateResponse,
  BiomarkerTelemetry,
} from '../types';
import { clearSession, getAccessToken } from './session';

const configuredApiOrigin = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
const API_BASE = configuredApiOrigin ? `${configuredApiOrigin}/api` : '/api';

export function isSameBackendOrigin(path: string, backendOrigin: string, appOrigin: string): boolean {
  return new URL(path, appOrigin).origin === new URL(backendOrigin, appOrigin).origin;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'athlete' | 'coach';
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface ConnectionProfile {
  id: string;
  name: string;
  email: string;
}

export interface CoachDirectoryEntry {
  id: string;
  name: string;
}

export type ConnectionStatus = 'pending' | 'accepted' | 'rejected';

export interface AthleteCoachConnection {
  id: string;
  athlete: ConnectionProfile;
  coach: ConnectionProfile;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ZumbaVideo {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  durationSeconds: number;
  category: string | null;
  difficulty: string | null;
  channelTitle: string;
  videoUrl: string;
}

export interface FoodSearchResult {
  id: number;
  description: string;
  provider: 'usda';
  servingSize: number | null;
  servingSizeUnit: string | null;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatsG: number | null;
}

export interface NutritionGoal {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
}

export interface NutritionMeal {
  id: string;
  foodId: string | null;
  description: string;
  servings: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  servingSize?: number | null;
  servingSizeUnit?: string | null;
  /** USDA values per listed serving; totals multiply these values by `servings`. */
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  eatenAt: string;
}

export interface DailyFoodLog {
  date: string;
  meals: NutritionMeal[];
  totals: NutritionGoal;
}

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

interface TaskCompletionResponse {
  success: boolean;
  result: { tier: string; multiplier: number; payout: number; txId: string };
  wallet: DopamineWalletState;
}

interface LeisureUnlockResponse {
  success: boolean;
  unlock: { id: string; title: string; unlockedAt: string };
  wallet: DopamineWalletState;
}

interface WorkoutSetResponse {
  success: boolean;
  volumeTonnageDelta: number;
  setNumber: number;
}

interface ImpulseResolutionResponse {
  success: boolean;
  action: 'approved' | 'dismissed';
}

interface OmniBarCommandResponse {
  success: boolean;
  message: string;
}

async function requestJson<T>(path: string, init?: RequestInit, authenticated = true): Promise<T> {
  const headers = new Headers(init?.headers);
  const trustedApiOrigin = configuredApiOrigin
    ? new URL(configuredApiOrigin, window.location.origin).origin
    : window.location.origin;
  const token = authenticated && isSameBackendOrigin(path, trustedApiOrigin, window.location.origin)
    ? getAccessToken()
    : null;
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(path, { ...init, headers, ...(token ? { redirect: 'error' } : {}) });
  if (authenticated && response.status === 401) {
    clearSession();
    window.dispatchEvent(new Event('lifesync:unauthorized'));
  }
  let payload: unknown;

  try {
    payload = await response.json();
  } catch (error) {
    if (response.status === 204) return undefined as T;
    if (!response.ok) {
      throw new Error(`Request failed (${response.status}) with a non-JSON response`, { cause: error });
    }
    throw error;
  }

  if (!response.ok) {
    const errorBody = payload && typeof payload === 'object'
      ? payload as { error_code?: unknown; code?: unknown; error?: unknown; message?: unknown }
      : {};
    const errorCode = typeof errorBody.error_code === 'string'
      ? errorBody.error_code
      : typeof errorBody.code === 'string' ? errorBody.code : null;
    const errorMessage = typeof errorBody.message === 'string'
      ? errorBody.message
      : typeof errorBody.error === 'string' ? errorBody.error : null;
    const details = [errorCode, errorMessage].filter(Boolean).join(': ');
    throw new ApiRequestError(response.status, `Request failed (${response.status})${details ? `: ${details}` : ''}`);
  }

  return payload as T;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export const api = {
  register(data: { email: string; password: string; name?: string }): Promise<AuthResponse> {
    return requestJson(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }, false);
  },

  login(data: { email: string; password: string }): Promise<AuthResponse> {
    return requestJson(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }, false);
  },

  getZumbaVideos(): Promise<ZumbaVideo[]> {
    return requestJson(`${API_BASE}/zumba/videos`);
  },

  getConnectionCoaches(): Promise<CoachDirectoryEntry[]> {
    return requestJson(`${API_BASE}/connections/directory`);
  },

  getMyConnections(): Promise<AthleteCoachConnection[]> {
    return requestJson(`${API_BASE}/connections/me`);
  },

  requestCoachConnection(coachId: string): Promise<AthleteCoachConnection> {
    return postJson(`${API_BASE}/connections/requests`, { coachId });
  },

  updateCoachConnection(id: string, status: Extract<ConnectionStatus, 'accepted' | 'rejected'>): Promise<AthleteCoachConnection> {
    return requestJson(`${API_BASE}/connections/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  },

  deleteCoachConnection(id: string): Promise<void> {
    return requestJson(`${API_BASE}/connections/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  searchFoods(query: string): Promise<FoodSearchResult[]> {
    const params = new URLSearchParams({ q: query });
    return requestJson(`${API_BASE}/nutrition/foods/search?${params}`);
  },

  getDailyFoodLog(date: string): Promise<DailyFoodLog> {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const params = new URLSearchParams({ date, timeZone });
    return requestJson(`${API_BASE}/nutrition/daily?${params}`);
  },

  getNutritionHistory(): Promise<DailyFoodLog[]> {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const params = new URLSearchParams({ timeZone });
    return requestJson(`${API_BASE}/nutrition/history?${params}`);
  },

  getNutritionGoals(): Promise<NutritionGoal> {
    return requestJson(`${API_BASE}/nutrition/goals`);
  },

  updateNutritionGoals(goals: NutritionGoal): Promise<NutritionGoal> {
    return requestJson(`${API_BASE}/nutrition/goals`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goals),
    });
  },

  async logFoodMeal(
    meal: { foodId: string | number; description: string; servings: number; mealType: NutritionMeal['mealType']; eatenAt: string },
    idempotencyKey: string,
  ): Promise<NutritionMeal> {
    if (!idempotencyKey.trim()) throw new TypeError('An idempotency key is required to log a meal.');
    return requestJson(`${API_BASE}/nutrition/meals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(meal),
    });
  },

  updateFoodMeal(id: string, meal: Partial<Pick<NutritionMeal, 'servings' | 'eatenAt' | 'mealType'>>): Promise<NutritionMeal> {
    return requestJson(`${API_BASE}/nutrition/meals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(meal),
    });
  },

  deleteFoodMeal(id: string): Promise<void> {
    return requestJson(`${API_BASE}/nutrition/meals/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  // --- Pillar I: Execution & Dopamine Engine ---
  getTasks(): Promise<Task[]> {
    return requestJson<Task[]>(`${API_BASE}/execution/tasks`);
  },

  createTask(data: Partial<Task>): Promise<Task> {
    return postJson<Task>(`${API_BASE}/execution/tasks`, data);
  },

  completeTask(id: string): Promise<TaskCompletionResponse> {
    return requestJson<TaskCompletionResponse>(`${API_BASE}/execution/tasks/${id}/complete`, { method: 'POST' });
  },

  forfeitTask(id: string): Promise<{ success: boolean; message: string; wallet: DopamineWalletState }> {
    return requestJson(`${API_BASE}/execution/tasks/${id}/forfeit`, { method: 'POST' });
  },

  getDopamineWallet(): Promise<DopamineWalletState> {
    return requestJson<DopamineWalletState>(`${API_BASE}/execution/wallet`);
  },

  unlockLeisure(leisureId: string): Promise<LeisureUnlockResponse> {
    return postJson<LeisureUnlockResponse>(`${API_BASE}/execution/unlock-leisure`, { leisureId });
  },

  // --- Pillar II: Strength & Overload Ledger ---
  getWorkoutState(): Promise<WorkoutStateResponse> {
    return requestJson<WorkoutStateResponse>(`${API_BASE}/workout/state`);
  },

  getWorkouts(): Promise<Workout[]> {
    return requestJson<Workout[]>(`${API_BASE}/workout/history`);
  },

  logWorkoutSet(setData: { exercise: string; weightKg: number; reps: number; rpe: number }): Promise<WorkoutSetResponse> {
    return postJson<WorkoutSetResponse>(`${API_BASE}/workout/set`, setData);
  },

  logWorkout(workoutData: Workout): Promise<Workout> {
    return postJson<Workout>(`${API_BASE}/workout/log`, workoutData);
  },

  // --- Pillar III: Fuel & Nutrition Matrix ---
  getDailyNutrition(): Promise<DailyNutritionResponse> {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
    const params = new URLSearchParams({ date: localDate });
    return Promise.all([
      requestJson<DailyFoodLog>(`${API_BASE}/nutrition/daily?${params}`),
      requestJson<NutritionGoal>(`${API_BASE}/nutrition/goals`),
    ]).then(([day, targets]) => ({
      meals: day.meals.map((meal) => ({
        _id: meal.id,
        name: meal.description,
        calories: meal.calories,
        proteinG: meal.proteinG,
        carbsG: meal.carbsG,
        fatsG: meal.fatsG,
        consumedAt: meal.eatenAt,
      })),
      totals: day.totals,
      targets,
      percentages: {
        calories: targets.calories ? Math.round(day.totals.calories / targets.calories * 100) : 0,
        protein: targets.proteinG ? Math.round(day.totals.proteinG / targets.proteinG * 100) : 0,
        carbs: targets.carbsG ? Math.round(day.totals.carbsG / targets.carbsG * 100) : 0,
        fats: targets.fatsG ? Math.round(day.totals.fatsG / targets.fatsG * 100) : 0,
      },
    }));
  },

  logMeal(mealData: Partial<MealLog>): Promise<MealLog> {
    return postJson<MealLog>(`${API_BASE}/nutrition/log`, mealData);
  },

  getAdaptiveRecipes(): Promise<AdaptiveRecipeResponse> {
    return requestJson<AdaptiveRecipeResponse>(`${API_BASE}/nutrition/adaptive-post-workout`);
  },

  classifyMealImage(imageDataBase64: string, promptHint?: string): Promise<unknown> {
    return postJson<unknown>(`${API_BASE}/vision/classify-meal`, { image: imageDataBase64, hint: promptHint });
  },

  // --- Pillar IV: Capital Runway & Finance ---
  getFinancialCockpit(): Promise<FinancialCockpitResponse> {
    return requestJson<FinancialCockpitResponse>(`${API_BASE}/finance/cockpit`);
  },

  quarantineImpulseItem(itemData: { name: string; cost: number; quarantineHours: number }): Promise<ImpulseVaultItem> {
    return postJson<ImpulseVaultItem>(`${API_BASE}/finance/impulse-vault`, itemData);
  },

  resolveImpulseItem(id: string, action: 'approved' | 'dismissed'): Promise<ImpulseResolutionResponse> {
    return postJson<ImpulseResolutionResponse>(`${API_BASE}/finance/impulse-vault/${id}/resolve`, { action });
  },

  getFinancialRunway(): Promise<FinancialRunwayResponse> {
    return requestJson<FinancialRunwayResponse>(`${API_BASE}/finance/runway`);
  },

  logTransaction(txData: Partial<FinanceTransaction>): Promise<FinanceTransaction> {
    return postJson<FinanceTransaction>(`${API_BASE}/finance/transaction`, txData);
  },

  getFinanceOverview(): Promise<FinanceOverview> {
    return requestJson<FinanceOverview>(`${API_BASE}/finance/overview`);
  },

  runOmniBarCommand(command: string): Promise<OmniBarCommandResponse> {
    return postJson<OmniBarCommandResponse>(`${API_BASE}/finance/omni-bar`, { command });
  },

  createStrategicGoal(goal: Partial<StrategicGoal>): Promise<StrategicGoal> {
    return postJson<StrategicGoal>(`${API_BASE}/finance/goals`, goal);
  },

  // --- Pillar V: Biomarkers & Biological Readiness ---
  getBiologicalState(): Promise<BiologicalStateResponse> {
    return requestJson<BiologicalStateResponse>(`${API_BASE}/biomarkers/state`);
  },

  logBiomarkers(logData: Partial<BiomarkerLog>): Promise<BiomarkerLog> {
    return postJson<BiomarkerLog>(`${API_BASE}/biomarkers/log`, logData);
  },

  getBiomarkers(): Promise<BiomarkerTelemetry> {
    return requestJson<BiomarkerTelemetry>(`${API_BASE}/biomarkers/current`);
  },

  logBiomarkerAction(actionType: string, value?: number): Promise<unknown> {
    return postJson<unknown>(`${API_BASE}/biomarkers/action`, { actionType, value });
  },
};
