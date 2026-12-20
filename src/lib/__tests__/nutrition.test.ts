import { describe, expect, it } from 'vitest';
import { estimateRecipeNutrition } from '../nutrition';

describe('estimateRecipeNutrition', () => {
  it('returns null when recipe has no ingredients', () => {
    expect(estimateRecipeNutrition({ ingredients: [], servings: 4 })).toBeNull();
  });

  it('returns null when no ingredients match known profiles', () => {
    expect(
      estimateRecipeNutrition({
        ingredients: [{ amount: '1', unit: 'pinch', name: 'mystery cosmic dust' }],
        servings: 2,
      })
    ).toBeNull();
  });

  it('estimates per-serving macros and flags isEstimate as true', () => {
    const result = estimateRecipeNutrition({
      servings: 2,
      ingredients: [
        { amount: '200', unit: 'g', name: 'chicken breast' },
        { amount: '100', unit: 'g', name: 'basmati rice' },
        { amount: '1', unit: 'tbsp', name: 'olive oil' },
        { amount: '1', unit: 'pinch', name: 'secret house blend' },
      ],
    });

    expect(result).not.toBeNull();
    expect(result?.isEstimate).toBe(true);
    expect(result?.servings).toBe(2);
    expect(result?.matchedIngredients).toBe(3);
    expect(result?.totalIngredients).toBe(4);
    expect(result!.calories).toBeGreaterThan(300);
    expect(result!.proteinG).toBeGreaterThan(30);
    expect(result!.carbsG).toBeGreaterThan(30);
    expect(result!.fatG).toBeGreaterThan(5);
  });

  it('keeps per-serving estimates consistent when scaling servingsOverride', () => {
    const recipe = {
      servings: 4,
      ingredients: [
        { amount: '400', unit: 'g', name: 'potatoes' },
        { amount: '2', unit: 'tbsp', name: 'cooking oil' },
      ],
    };
    const base = estimateRecipeNutrition(recipe, 4);
    const doubled = estimateRecipeNutrition(recipe, 8);
    expect(base?.calories).toBe(doubled?.calories);
    expect(doubled?.servings).toBe(8);
  });
});
