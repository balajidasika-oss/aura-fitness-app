import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { api, ApiRequestError } from '../services/api';
import type { DailyFoodLog, FoodSearchResult, NutritionGoal, NutritionMeal } from '../services/api';
import { NutritionTracker } from './NutritionTracker';

const goal: NutritionGoal = { calories: 2000, proteinG: 120, carbsG: 250, fatsG: 70 };
const food: FoodSearchResult = {
  id: 123456,
  description: 'Apple, raw',
  provider: 'usda',
  servingSize: 100,
  servingSizeUnit: 'g',
  calories: 52,
  proteinG: 0.3,
  carbsG: 13.8,
  fatsG: 0.2,
};

function dailyLog(meals: NutritionMeal[] = []): DailyFoodLog {
  return {
    date: '2026-09-30',
    meals,
    totals: { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('NutritionTracker', () => {
  it('lets a first-time user set goals when the API reports that none exist', async () => {
    vi.spyOn(api, 'getDailyFoodLog').mockResolvedValue(dailyLog());
    vi.spyOn(api, 'getNutritionGoals').mockRejectedValue(new ApiRequestError(404, 'Request failed (404)'));
    const saveGoals = vi.spyOn(api, 'updateNutritionGoals').mockResolvedValue(goal);

    render(<NutritionTracker />);
    await screen.findByRole('heading', { name: 'Set daily goals' });
    fireEvent.change(screen.getByLabelText('calories'), { target: { value: '2000' } });
    fireEvent.change(screen.getByLabelText('proteinG'), { target: { value: '120' } });
    fireEvent.change(screen.getByLabelText('carbsG'), { target: { value: '250' } });
    fireEvent.change(screen.getByLabelText('fatsG'), { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save goals' }));

    await screen.findByText('Nutrition goals saved.');
    expect(saveGoals).toHaveBeenCalledWith(goal);
  });

  it('searches, scales and persists a selected USDA food with serving and meal type', async () => {
    const meal: NutritionMeal = {
      id: 'meal-1',
      foodId: String(food.id),
      description: food.description,
      servings: 2,
      mealType: 'lunch',
      calories: 52,
      proteinG: 0.3,
      carbsG: 13.8,
      fatsG: 0.2,
      eatenAt: '2026-09-30T12:00:00.000Z',
    };
    const getDaily = vi.spyOn(api, 'getDailyFoodLog')
      .mockResolvedValueOnce(dailyLog())
      .mockResolvedValueOnce(dailyLog([meal]))
      .mockResolvedValueOnce(dailyLog([{ ...meal, servings: 3 }]));
    vi.spyOn(api, 'getNutritionGoals').mockResolvedValue(goal);
    vi.spyOn(api, 'searchFoods').mockResolvedValue([food]);
    const logFood = vi.spyOn(api, 'logFoodMeal').mockResolvedValue(meal);
    const updateMeal = vi.spyOn(api, 'updateFoodMeal').mockResolvedValue({ ...meal, servings: 3 });

    render(<NutritionTracker />);
    await screen.findByRole('heading', { name: 'Daily goals' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search foods' }), { target: { value: 'apple' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Log' }));
    fireEvent.change(screen.getByLabelText(/Servings/), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Meal type'), { target: { value: 'lunch' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save meal' }));

    await screen.findByText('Meal saved.');
    expect(logFood).toHaveBeenCalledWith(expect.objectContaining({
      foodId: String(food.id),
      servings: 2,
      mealType: 'lunch',
      eatenAt: expect.any(String),
    }), expect.any(String));
    expect(getDaily).toHaveBeenCalledTimes(2);
    expect(await screen.findByText(/Apple, raw · lunch · 2 × 52 kcal\/serving/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Servings for Apple, raw'), { target: { value: '3' } });
    fireEvent.blur(screen.getByLabelText('Servings for Apple, raw'));
    await screen.findByText(/Apple, raw · lunch · 3 × 52 kcal\/serving/);
    expect(updateMeal).toHaveBeenCalledWith(meal.id, { servings: 3 });
  });
});
