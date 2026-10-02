import type { FoodSearchResult, NutritionMeal } from '../services/api';

export type CompleteFoodSearchResult = FoodSearchResult & {
  servingSize: number;
  servingSizeUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
};

export interface ScaledMacros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
}

export function hasCompleteFoodNutrition(food: FoodSearchResult): food is CompleteFoodSearchResult {
  return food.servingSize !== null
    && Number.isFinite(food.servingSize)
    && food.servingSize > 0
    && typeof food.servingSizeUnit === 'string'
    && food.servingSizeUnit.trim().length > 0
    && [food.calories, food.proteinG, food.carbsG, food.fatsG].every(
    (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0,
  );
}

export function scaleFoodMacros(food: CompleteFoodSearchResult, servings: number): ScaledMacros {
  if (!Number.isFinite(servings) || servings <= 0) {
    throw new RangeError('Servings must be a positive number.');
  }
  return {
    calories: food.calories * servings,
    proteinG: food.proteinG * servings,
    carbsG: food.carbsG * servings,
    fatsG: food.fatsG * servings,
  };
}

export function sumMealMacros(meals: NutritionMeal[]): ScaledMacros {
  return meals.reduce((totals, meal) => ({
    calories: totals.calories + meal.calories * meal.servings,
    proteinG: totals.proteinG + meal.proteinG * meal.servings,
    carbsG: totals.carbsG + meal.carbsG * meal.servings,
    fatsG: totals.fatsG + meal.fatsG * meal.servings,
  }), { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 });
}
