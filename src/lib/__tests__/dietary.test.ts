import { describe, expect, it } from 'vitest';
import {
  isDairyFreeRecipe,
  isQuickMealRecipe,
  isVegetarianRecipe,
  matchesAllDietaryFilters,
} from '../dietary';
import type { Recipe } from '../../types/recipe';

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'test-1',
    ownerId: 'local',
    title: 'Aloo Sabzi',
    subtitle: 'Simple home-style spiced potatoes',
    category: 'Dinner',
    prepMinutes: 10,
    cookMinutes: 20,
    servings: 4,
    difficulty: 'Easy',
    photoKey: 'aloo_sabzi',
    photoUrl: '',
    cardTone: 'oat',
    ingredients: [
      { amount: '4', unit: '', name: 'potatoes, diced' },
      { amount: '2', unit: 'tbsp', name: 'oil' },
      { amount: '1', unit: 'tsp', name: 'cumin seeds' },
    ],
    steps: ['Cook potatoes with spices until tender.'],
    notes: '',
    source: '',
    collectionId: '',
    isFavorite: false,
    timesCooked: 0,
    ...overrides,
  };
}

describe('dietary filters', () => {
  it('identifies vegetarian vs non-vegetarian recipes accurately', () => {
    const veg = makeRecipe();
    const chicken = makeRecipe({
      title: 'Chicken Karahi',
      ingredients: [{ amount: '500', unit: 'g', name: 'chicken pieces' }],
    });
    const stock = makeRecipe({
      title: 'Savory Rice',
      ingredients: [{ amount: '2', unit: 'cup', name: 'chicken stock' }],
    });

    expect(isVegetarianRecipe(veg)).toBe(true);
    expect(isVegetarianRecipe(chicken)).toBe(false);
    expect(isVegetarianRecipe(stock)).toBe(false);
  });

  it('detects dairy while allowing plant-based exceptions', () => {
    const dairyFree = makeRecipe({
      title: 'Coconut Curry',
      ingredients: [
        { amount: '1', unit: 'cup', name: 'coconut milk' },
        { amount: '2', unit: 'tbsp', name: 'peanut butter' },
        { amount: '1/2', unit: 'cup', name: 'almond milk' },
      ],
    });
    const withPaneer = makeRecipe({
      title: 'Palak Paneer',
      ingredients: [
        { amount: '250', unit: 'g', name: 'paneer cubes' },
        { amount: '1', unit: 'tbsp', name: 'ghee' },
      ],
    });

    expect(isDairyFreeRecipe(dairyFree)).toBe(true);
    expect(isDairyFreeRecipe(withPaneer)).toBe(false);
  });

  it('flags quick meals as 30 minutes or less', () => {
    expect(isQuickMealRecipe({ prepMinutes: 10, cookMinutes: 20 })).toBe(true);
    expect(isQuickMealRecipe({ prepMinutes: 15, cookMinutes: 20 })).toBe(false);
    expect(isQuickMealRecipe({ prepMinutes: 0, cookMinutes: 0 })).toBe(false);
  });

  it('combines multiple dietary filters with AND semantics', () => {
    const alooSabzi = makeRecipe({ prepMinutes: 10, cookMinutes: 20 });
    const palakPaneer = makeRecipe({
      title: 'Palak Paneer',
      prepMinutes: 10,
      cookMinutes: 20,
      ingredients: [{ amount: '250', unit: 'g', name: 'paneer' }],
    });
    const slowVeg = makeRecipe({ prepMinutes: 20, cookMinutes: 40 });

    expect(matchesAllDietaryFilters(alooSabzi, ['vegetarian', 'dairy-free', 'quick'])).toBe(true);
    expect(matchesAllDietaryFilters(palakPaneer, ['vegetarian', 'dairy-free'])).toBe(false);
    expect(matchesAllDietaryFilters(slowVeg, ['vegetarian', 'quick'])).toBe(false);
  });
});
