import { describe, expect, it } from 'vitest';
import {
  formatIngredientLine,
  formatMinutes,
  isSafePhotoUrl,
  isValidIdString,
  sanitizeRecipeDraft,
  scaleAmount,
} from '../scaling';

describe('scaling and validation helpers', () => {
  it('scales integer and fraction amounts accurately', () => {
    expect(scaleAmount('2', 1.5)).toBe('3');
    expect(scaleAmount('1/2', 3)).toBe('1 ½');
    expect(scaleAmount('1 1/2', 2)).toBe('3');
    expect(scaleAmount('½', 0.5)).toBe('¼');
    expect(scaleAmount('pinch', 3)).toBe('pinch');
  });

  it('formats ingredient lines and durations', () => {
    expect(formatIngredientLine({ amount: '1', unit: 'cup', name: 'rice' }, 2)).toBe('2 cup rice');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 hr');
    expect(formatMinutes(95)).toBe('1 hr 35 min');
  });

  it('validates safe https photo URLs and document IDs', () => {
    expect(isSafePhotoUrl('https://example.com/photo.jpg')).toBe(true);
    expect(isSafePhotoUrl('javascript:alert(1)')).toBe(false);
    expect(isSafePhotoUrl('http://example.com/photo.jpg')).toBe(false);
    expect(isSafePhotoUrl('')).toBe(true);

    expect(isValidIdString('starter-aloo-sabzi')).toBe(true);
    expect(isValidIdString('bad/id')).toBe(false);
    expect(isValidIdString('')).toBe(false);
  });

  it('sanitizes recipe drafts and rejects missing required fields', () => {
    const missingTitle = sanitizeRecipeDraft({
      title: '   ',
      subtitle: '',
      category: 'Dinner',
      prepMinutes: 10,
      cookMinutes: 20,
      servings: 4,
      difficulty: 'Easy',
      photoKey: 'aloo_sabzi',
      photoUrl: '',
      cardTone: 'oat',
      ingredients: [{ amount: '1', unit: 'cup', name: 'rice' }],
      steps: ['Cook rice.'],
      notes: '',
      source: '',
      collectionId: '',
      isFavorite: false,
    });
    expect(missingTitle.valid).toBe(false);

    const validDraft = sanitizeRecipeDraft({
      title: '  Daal Chawal  ',
      subtitle: 'Comforting lentils and rice',
      category: 'Dinner',
      prepMinutes: 10,
      cookMinutes: 25,
      servings: 99,
      difficulty: 'Easy',
      photoKey: 'daal_chawal',
      photoUrl: '',
      cardTone: 'oat',
      ingredients: [
        { amount: '1', unit: 'cup', name: 'yellow lentils' },
        { amount: '', unit: '', name: '   ' },
      ],
      steps: ['Rinse and simmer lentils.', '   '],
      notes: 'Serve hot with ghee.',
      source: '',
      collectionId: '',
      isFavorite: true,
    });

    expect(validDraft.valid).toBe(true);
    expect(validDraft.data?.title).toBe('Daal Chawal');
    expect(validDraft.data?.servings).toBe(48);
    expect(validDraft.data?.ingredients).toHaveLength(1);
    expect(validDraft.data?.steps).toHaveLength(1);
  });
});
