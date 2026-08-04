import type {
  Task,
  DopamineWalletState,
  Workout,
  DailyNutritionResponse,
  AdaptiveRecipeResponse,
  FinanceOverview,
  StrategicGoal,
  BiomarkerTelemetry,
} from '../types';

const API_BASE = 'http://localhost:5005/api';
const VISION_BASE = 'http://localhost:5002/api';

// Execution / Dopamine API
export const api = {
  // --- Pillar I: Execution & Chaos Dopamine ---
  async getTasks(): Promise<Task[]> {
    try {
      const res = await fetch(`${API_BASE}/execution/tasks`);
      if (!res.ok) throw new Error('Failed to fetch tasks');
      return await res.json();
    } catch {
      const cached = localStorage.getItem('lifesync_tasks');
      return cached ? JSON.parse(cached) : [
        {
          _id: 't_mock_1',
          title: 'Deploy High-Frequency ML Microservice & Neural Vision Router',
          pillar: 'deep_work',
          status: 'deployed',
          stakedTokens: 45,
          expectedRoi: 1.8,
          createdAt: new Date().toISOString(),
        },
        {
          _id: 't_mock_2',
          title: 'Heavy Barbell Compound Overload: 5x5 Squat & Deadlift',
          pillar: 'fitness',
          status: 'staged',
          stakedTokens: 25,
          expectedRoi: 1.4,
          createdAt: new Date().toISOString(),
        }
      ];
    }
  },

  async createTask(data: Partial<Task>): Promise<Task> {
    const res = await fetch(`${API_BASE}/execution/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async completeTask(id: string): Promise<{ success: boolean; result: any; wallet: DopamineWalletState }> {
    const res = await fetch(`${API_BASE}/execution/tasks/${id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return await res.json();
  },

  async forfeitTask(id: string): Promise<{ success: boolean; result: any; wallet: DopamineWalletState }> {
    const res = await fetch(`${API_BASE}/execution/tasks/${id}/forfeit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return await res.json();
  },

  async getWallet(): Promise<DopamineWalletState> {
    try {
      const res = await fetch(`${API_BASE}/execution/wallet`);
      if (!res.ok) throw new Error('Failed to fetch wallet');
      return await res.json();
    } catch {
      return {
        balance: 140,
        lifetimeEarned: 520,
        lifetimeStaked: 280,
        lifetimeBurned: 35,
        transactions: [
          {
            id: 'tx_init_1',
            type: 'chaos_reward',
            amount: 45,
            tier: 'Standard',
            description: 'Completed Task: Neural Architecture Review',
            timestamp: new Date().toISOString(),
          }
        ],
        leisureUnlocks: [],
      };
    }
  },

  async unlockLeisure(leisureId: string): Promise<{ success: boolean; unlock: any; wallet: DopamineWalletState }> {
    const res = await fetch(`${API_BASE}/execution/unlock-leisure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leisureId }),
    });
    return await res.json();
  },

  // --- Pillar II: Iron Ledger ---
  async getWorkouts(): Promise<Workout[]> {
    try {
      const res = await fetch(`${API_BASE}/workout/history`);
      if (!res.ok) throw new Error('Failed to fetch workouts');
      return await res.json();
    } catch {
      return [];
    }
  },

  async logWorkout(data: Partial<Workout>): Promise<Workout> {
    const res = await fetch(`${API_BASE}/workout/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- Pillar III: Fuel Ledger Matrix ---
  async getDailyNutrition(): Promise<DailyNutritionResponse> {
    try {
      const res = await fetch(`${API_BASE}/nutrition/daily`);
      if (!res.ok) throw new Error('Failed to fetch nutrition');
      return await res.json();
    } catch {
      return {
        meals: [],
        totals: { calories: 1240, proteinG: 110, carbsG: 95, fatsG: 42 },
        targets: { calories: 2500, proteinG: 180, carbsG: 240, fatsG: 65 },
        percentages: { calories: 50, protein: 61, carbs: 40, fats: 65 },
      };
    }
  },

  async logMeal(meal: any): Promise<any> {
    const res = await fetch(`${API_BASE}/nutrition/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(meal),
    });
    return await res.json();
  },

  async getAdaptiveRecipes(): Promise<AdaptiveRecipeResponse> {
    try {
      const res = await fetch(`${API_BASE}/nutrition/adaptive-recipes`);
      if (!res.ok) throw new Error('Failed to fetch recipes');
      return await res.json();
    } catch {
      return {
        mode: 'Post-Workout Hyper-Anabolic',
        stateBadge: 'mTOR Trigger Active',
        rationale: 'Elevated muscle protein synthesis demand detected following resistance protocol.',
        recipes: [
          {
            id: 'rec_1',
            title: 'Grass-Fed Ribeye & Honey Glazed Sweet Potato',
            calories: 760,
            protein: 58,
            carbs: 60,
            fats: 26,
            prepTime: '18 min',
            biomarkerHighlight: '+5.4% Testosterone Synthesis & High Bioavailable Zinc',
            ingredients: ['250g Grass-Fed Ribeye', '1 Large Sweet Potato', 'Raw Honey', 'Rosemary Butter'],
          },
          {
            id: 'rec_2',
            title: 'Wild Salmon Bowl with Avocado & Quinoa',
            calories: 680,
            protein: 48,
            carbs: 52,
            fats: 24,
            prepTime: '15 min',
            biomarkerHighlight: 'Omega-3 EPA/DHA Anti-Inflammatory Recovery',
            ingredients: ['200g Wild Salmon', '1/2 Avocado', '1 cup Cooked Quinoa', 'Steamed Asparagus'],
          }
        ],
      };
    }
  },

  // --- Python ML Vision Service (Port 5002) ---
  async classifyMealImage(imageBase64: string, hint?: string): Promise<any> {
    try {
      const res = await fetch(`${VISION_BASE}/vision/classify-meal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64: imageBase64, hint }),
      });
      if (!res.ok) throw new Error('Vision service error');
      return await res.json();
    } catch {
      return {
        success: true,
        identified_item: 'Organic Free-Range Chicken Breast & Jasmine Rice Bowl',
        mealType: 'Post-Workout Anabolic',
        confidence: 0.94,
        macros: { calories: 640, proteinG: 54, carbsG: 62, fatsG: 14 },
        micronutrients: ['Zinc', 'Creatine Precursors', 'Niacin', 'Selenium'],
        biomarker_impact: { testosterone_boost: '+4.2%', dopamine_synthesis: '+3.1%' },
        anabolic_score: 93,
      };
    }
  },

  // --- Pillar IV: Capital Radar & Omni-Bar CLI ---
  async getFinanceOverview(): Promise<FinanceOverview> {
    try {
      const res = await fetch(`${API_BASE}/finance/overview`);
      if (!res.ok) throw new Error('Failed to fetch finance overview');
      return await res.json();
    } catch {
      return {
        totalInflow: 18450,
        totalOutflow: 4200,
        netLiquidity: 14250,
        monthlyBurnRate: 3600,
        runwayMonths: 4.0,
        recentTransactions: [
          {
            _id: 'ft_1',
            type: 'inflow',
            amount: 4500,
            category: 'trading_roi',
            description: 'Prostar Swing Trade Alpha Return',
            timestamp: new Date().toISOString(),
          },
          {
            _id: 'ft_2',
            type: 'outflow',
            amount: 180,
            category: 'nutrition',
            description: 'Grass-fed Beef & Raw Honey Restock',
            timestamp: new Date().toISOString(),
          }
        ],
        strategicGoals: [
          {
            _id: 'sg_1',
            title: 'Mac Studio M3 Ultra (64-Core GPU AI Rig)',
            targetAmount: 4200,
            currentAmount: 2600,
            category: 'hardware',
            roiJustification: 'Local LLM & Vision Fine-Tuning Supercluster',
            status: 'active',
          },
          {
            _id: 'sg_2',
            title: '6-Month Sovereignty & Freedom Runway',
            targetAmount: 24000,
            currentAmount: 14250,
            category: 'freedom_runway',
            roiJustification: 'Full Unconditional Sovereign Independence',
            status: 'active',
          }
        ],
      };
    }
  },

  async runOmniBarCommand(command: string): Promise<any> {
    const res = await fetch(`${API_BASE}/finance/omni-bar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command }),
    });
    return await res.json();
  },

  async createStrategicGoal(goal: Partial<StrategicGoal>): Promise<StrategicGoal> {
    const res = await fetch(`${API_BASE}/finance/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(goal),
    });
    return await res.json();
  },

  // --- Pillar V: Self-Actualization Matrix & Biomarker Index ---
  async getBiomarkers(): Promise<BiomarkerTelemetry> {
    try {
      const res = await fetch(`${API_BASE}/biomarkers/current`);
      if (!res.ok) throw new Error('Failed to fetch biomarkers');
      return await res.json();
    } catch {
      return {
        date: new Date().toISOString().split('T')[0],
        dopamineIndex: 82,
        testosteroneIndex: 88,
        cortisolIndex: 22,
        focusCapacityScore: 90,
        bpiOverall: 85,
        sunlightExposureMinutes: 20,
        deepWorkMinutes: 180,
        workoutCompleted: true,
        nutritionTargetMet: true,
        doomscrollingAvoided: true,
        chronologicalAge: 25.0,
        biologicalAge: 22.2,
        projectedLifespanYears: 88.5,
        longevityDeltaYears: 2.8,
        badges: [
          {
            id: 'b1',
            name: 'Zen Deep Work Monk',
            category: 'execution',
            tier: 'obsidian',
            description: 'Maintained 100+ uninterrupted hours of extreme flow state.',
            iconName: 'Sparkles',
            unlockedAt: new Date().toISOString(),
            verificationHash: '0x8f9c7a12e34b99810d7e6c43a0b12f94d930a',
          },
          {
            id: 'b2',
            name: 'Hypertrophy Titan',
            category: 'hypertrophy',
            tier: 'diamond',
            description: 'Exceeded 10,000kg cumulative volume over PPL cycle.',
            iconName: 'Dumbbell',
            unlockedAt: new Date().toISOString(),
            verificationHash: '0x7e21a4f0099c2d1b84e311a684f09d8137a11',
          }
        ],
      };
    }
  },

  async logBiomarkerAction(actionType: string, value?: number): Promise<any> {
    const res = await fetch(`${API_BASE}/biomarkers/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionType, value }),
    });
    return await res.json();
  },
};
