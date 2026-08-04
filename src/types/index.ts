export type PillarType = 'deep_work' | 'fitness' | 'nutrition' | 'finance' | 'mindset';

export interface Task {
  _id: string;
  title: string;
  description?: string;
  pillar: PillarType;
  status: 'backlog' | 'staged' | 'deployed' | 'completed' | 'forfeited';
  stakedTokens: number;
  expectedRoi: number;
  tokensWon?: number;
  deadline?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  type: 'chaos_reward' | 'task_stake' | 'task_payout' | 'task_forfeit' | 'leisure_unlock' | 'bonus';
  amount: number;
  description: string;
  timestamp: string;
  tier?: 'Jackpot' | 'Standard' | 'Void';
}

export interface LeisureUnlock {
  id: string;
  name: string;
  tokenCost: number;
  unlockedAt: string;
  durationMinutes: number;
  status: 'active' | 'expired';
}

export interface DopamineWalletState {
  balance: number;
  lifetimeEarned: number;
  lifetimeStaked: number;
  lifetimeBurned: number;
  transactions: WalletTransaction[];
  leisureUnlocks: LeisureUnlock[];
}

export interface WorkoutSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
  completed: boolean;
}

export interface ExerciseLog {
  name: string;
  targetMuscle: string;
  sets: WorkoutSet[];
  notes?: string;
}

export interface Workout {
  _id?: string;
  split: 'Push' | 'Pull' | 'Legs' | 'Upper' | 'Lower' | 'Full Body' | 'Cardio';
  name: string;
  durationMinutes: number;
  totalVolumeKg: number;
  perceivedStrain: number;
  testosteroneBoostFactor: number;
  exercises: ExerciseLog[];
  completedAt: string;
}

export interface WorkoutStateResponse {
  currentVolumeTonnage: number;
  setsCompleted: number;
  recentWorkouts: Workout[];
}

export interface NutritionMacros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
}

export interface MealLog {
  _id?: string;
  name: string;
  mealType?: 'Breakfast' | 'Lunch' | 'Dinner' | 'Post-Workout Anabolic' | 'Snack';
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  micronutrients?: string[];
  source?: 'manual' | 'vision_ai' | 'adaptive_recipe';
  imageUrl?: string;
  visionConfidence?: number;
  anabolicWindowMet?: boolean;
  consumedAt?: string;
}

export interface DailyNutritionResponse {
  meals: MealLog[];
  totals: NutritionMacros;
  targets: NutritionMacros;
  percentages: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
}

export interface AdaptiveRecipe {
  id: string;
  title: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  prepTime: string;
  biomarkerHighlight: string;
  ingredients: string[];
}

export interface AdaptiveRecipeResponse {
  mode: string;
  stateBadge: string;
  rationale: string;
  recipes: AdaptiveRecipe[];
}

export interface FinanceTransaction {
  _id?: string;
  type: 'inflow' | 'outflow' | 'expense' | 'income';
  amount: number;
  category: string;
  description: string;
  commandRaw?: string;
  timestamp?: string;
}

export interface ImpulseVaultItem {
  id: string;
  name: string;
  cost: number;
  quarantinedAt: string;
  unlocksAt: string;
  status: 'quarantined' | 'approved' | 'dismissed';
}

export interface StrategicGoal {
  _id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  category: 'hardware' | 'biohacking' | 'venture' | 'freedom_runway';
  deadline?: string;
  roiJustification?: string;
  status: 'active' | 'acquired';
}

export interface FinancialCockpitResponse {
  runwayMonths: number;
  liquidRunway: number;
  monthlyBurnRate: number;
  impulseVault: ImpulseVaultItem[];
  recentTransactions: FinanceTransaction[];
}

export interface FinancialRunwayResponse {
  runwayMonths: number;
  liquidSavings: number;
  monthlyBurn: number;
  savingsRate: number;
  freedomProgressPercent: number;
  transactions: FinanceTransaction[];
}

export interface FinanceOverview {
  totalInflow: number;
  totalOutflow: number;
  netLiquidity: number;
  monthlyBurnRate: number;
  runwayMonths: number;
  recentTransactions: FinanceTransaction[];
  strategicGoals: StrategicGoal[];
}

export interface CryptographicBadge {
  id: string;
  name: string;
  category: 'execution' | 'hypertrophy' | 'biohacking' | 'capital' | 'mastery';
  tier: 'bronze' | 'silver' | 'gold' | 'diamond' | 'obsidian';
  description: string;
  iconName: string;
  unlockedAt?: string;
  verificationHash: string;
}

export interface BiomarkerLog {
  id?: string;
  hrv: number;
  sleepScore: number;
  restingHeartRate: number;
  timestamp: string;
}

export interface BiologicalStateResponse {
  readinessScore: number;
  state: string;
  hrvBaseline: number;
  restingHeartRate: number;
  sleepEfficiency: number;
  biologicalAgeDelta: number;
}

export interface BiomarkerTelemetry {
  _id?: string;
  date: string;
  dopamineIndex: number;
  testosteroneIndex: number;
  cortisolIndex: number;
  focusCapacityScore: number;
  bpiOverall: number;
  sunlightExposureMinutes: number;
  deepWorkMinutes: number;
  workoutCompleted: boolean;
  nutritionTargetMet: boolean;
  doomscrollingAvoided: boolean;
  chronologicalAge: number;
  biologicalAge: number;
  projectedLifespanYears: number;
  longevityDeltaYears: number;
  badges: CryptographicBadge[];
}
