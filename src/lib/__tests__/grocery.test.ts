import { describe, expect, it } from 'vitest';
import {
  analyzeRecipeIngredients,
  computeGroceryMerge,
  formatGroceryLabel,
  parseGroceryLabel,
  parsePantryTerms,
} from '../grocery';
import type { GroceryItem } from '../../types/recipe';

describe('grocery helpers', () => {
  it('parses and formats grocery labels cleanly', () => {
    expect(parseGroceryLabel('2 kg potatoes')).toEqual({
      quantity: '2',
      unit: 'kg',
      name: 'potatoes',
    });
    expect(parseGroceryLabel('1 1/2 cups Basmati rice')).toEqual({
      quantity: '1 1/2',
      unit: 'cup',
      name: 'Basmati rice',
    });
    expect(formatGroceryLabel('500', 'g', 'tomatoes')).toBe('500 g tomatoes');
  });

  it('parses comma-separated pantry search terms while preserving multi-word phrases', () => {
    expect(parsePantryTerms('potatoes, tomatoes, onions')).toEqual([
      'potatoes',
      'tomatoes',
      'onions',
    ]);
    expect(parsePantryTerms('  green chillies,  garlic paste  ')).toEqual([
      'green chillies',
      'garlic paste',
    ]);
  });

  it('matches recipe ingredients with synonym awareness', () => {
    const recipe = {
      title: 'Vegetable Pulao',
      subtitle: 'Fragrant rice with seasonal vegetables',
      category: 'Dinner',
      ingredients: [
        { amount: '2', unit: 'cup', name: 'basmati rice' },
        { amount: '2', unit: '', name: 'potatoes, cubed' },
        { amount: '1', unit: '', name: 'carrots' },
      ],
    };
    const analysis = analyzeRecipeIngredients(recipe, ['pulav', 'potato']);
    expect(analysis.score).toBeGreaterThan(0);
    expect(analysis.matchedTerms).toContain('pulav');
    expect(analysis.matchedTerms).toContain('potato');
    expect(analysis.missingIngredientIndexes.length).toBeGreaterThan(0);
  });

  it('merges duplicate metric items into combined quantities', () => {
    const existing: GroceryItem[] = [
      {
        id: 'g1',
        ownerId: 'local',
        label: '500 g tomatoes',
        recipeTitle: 'Aloo Sabzi',
        checked: false,
      },
    ];
    const { updates, creates, mergedCount } = computeGroceryMerge(existing, [
      { label: '1 kg tomato', recipeTitle: 'Chicken Karahi' },
      { label: '1 bunch coriander', recipeTitle: 'Chicken Karahi' },
    ]);

    expect(mergedCount).toBe(1);
    expect(updates).toHaveLength(1);
    expect(updates[0].nextLabel).toBe('1 1/2 kg tomato');
    expect(updates[0].nextRecipeTitle).toContain('Aloo Sabzi');
    expect(updates[0].nextRecipeTitle).toContain('Chicken Karahi');
    expect(creates).toHaveLength(1);
    expect(creates[0].label).toBe('1 bunch coriander');
  });
});
