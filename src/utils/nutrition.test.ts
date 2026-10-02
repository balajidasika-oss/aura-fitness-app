import { describe, expect, it } from 'vitest';
import { hasCompleteFoodNutrition, scaleFoodMacros, sumMealMacros } from './nutrition';
import type { CompleteFoodSearchResult } from './nutrition';
import type { NutritionMeal } from '../services/api';

const food: CompleteFoodSearchResult = {
  id: 123456,
  description: 'USDA example food',
  provider: 'usda',
  servingSize: 100,
  servingSizeUnit: 'g',
  calories: 120,
  proteinG: 10,
  carbsG: 20,
  fatsG: 4,
};

describe('food macro scaling', () => {
  it('scales USDA nutrients for the selected serving multiplier', () => {
    expect(scaleFoodMacros(food, 1.5)).toEqual({
      calories: 180,
      proteinG: 15,
      carbsG: 30,
      fatsG: 6,
    });
  });

  it('rejects zero, negative, or non-finite serving multipliers', () => {
    expect(() => scaleFoodMacros(food, 0)).toThrow(RangeError);
    expect(() => scaleFoodMacros(food, -1)).toThrow(RangeError);
    expect(() => scaleFoodMacros(food, Number.NaN)).toThrow(RangeError);
  });

  it('does not calculate or permit logging when the provider omits a nutrient', () => {
    const incomplete = { ...food, fatsG: null };
    expect(hasCompleteFoodNutrition(incomplete)).toBe(false);
  });

  it('derives daily totals from persisted per-serving macros and servings', () => {
    const meals: NutritionMeal[] = [{
      id: 'meal-1',
      foodId: 'food-1',
      description: 'USDA example food',
      servings: 1.5,
      mealType: 'breakfast',
      calories: 120,
      proteinG: 10,
      carbsG: 20,
      fatsG: 4,
      eatenAt: '2026-09-30T07:00:00.000Z',
    }];
    expect(sumMealMacros(meals)).toEqual({
      calories: 180,
      proteinG: 15,
      carbsG: 30,
      fatsG: 6,
    });
  });
});
