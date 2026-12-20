import { describe, expect, it } from 'vitest';
import {
  analyzeRecipeIngredients,
  computeGroceryMerge,
  consolidateGroceryList,
  countCombinableDuplicates,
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

  it('merges compatible US volume, US weight, and unitless/pcs items', () => {
    const existing: GroceryItem[] = [
      { id: 'v1', ownerId: 'local', label: '2 tbsp oil', recipeTitle: 'A', checked: false },
      { id: 'w1', ownerId: 'local', label: '8 oz chicken', recipeTitle: 'A', checked: false },
      { id: 'c1', ownerId: 'local', label: '2 eggs', recipeTitle: 'A', checked: false },
    ];
    const { updates, creates, mergedCount } = computeGroceryMerge(existing, [
      { label: '3 tsp oil', recipeTitle: 'B' },
      { label: '1 lb chicken', recipeTitle: 'B' },
      { label: '4 pcs egg', recipeTitle: 'B' },
    ]);

    expect(mergedCount).toBe(3);
    expect(creates).toHaveLength(0);
    expect(updates.find((u) => u.item.id === 'v1')?.nextLabel).toBe('3 tbsp oil');
    expect(updates.find((u) => u.item.id === 'w1')?.nextLabel).toBe('1 1/2 lb chicken');
    expect(updates.find((u) => u.item.id === 'c1')?.nextLabel).toBe('6 pcs egg');
  });

  it('consolidates duplicate unchecked items and counts combinable entries', () => {
    const items: GroceryItem[] = [
      { id: '1', ownerId: 'local', label: '250 g onions', recipeTitle: 'Curry', checked: false },
      { id: '2', ownerId: 'local', label: '500 g onion', recipeTitle: 'Biryani', checked: false },
      { id: '3', ownerId: 'local', label: '1 cup milk', recipeTitle: 'Chai', checked: false },
      { id: '4', ownerId: 'local', label: '1 cup milk', recipeTitle: 'Oats', checked: false },
    ];

    expect(countCombinableDuplicates(items)).toBe(2);
    const result = consolidateGroceryList(items);
    expect(result.mergedCount).toBe(2);
    expect(result.deleteIds).toEqual(['2', '4']);
    expect(result.updates.find((u) => u.item.id === '1')?.nextLabel).toBe('750 g onion');
    expect(result.updates.find((u) => u.item.id === '3')?.nextRecipeTitle).toBe('Chai, Oats');
  });
});
