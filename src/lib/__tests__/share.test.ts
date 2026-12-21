import { describe, expect, it } from 'vitest';
import {
  buildLocalShareUrl,
  buildReadableRecipeText,
  decodeLocalSharePayload,
  generateShareId,
  sanitizePhotoKeyForSharing,
} from '../share';
import type { Recipe } from '../../types/recipe';

const sampleRecipe: Recipe = {
  id: 'rec-share-1',
  ownerId: 'local',
  title: 'Chicken Biryani',
  subtitle: 'Layered basmati rice with spiced chicken',
  category: 'Dinner',
  prepMinutes: 25,
  cookMinutes: 40,
  servings: 6,
  difficulty: 'Moderate',
  photoKey: 'upload_local_only_key',
  photoUrl: '',
  cardTone: 'honey',
  ingredients: [
    { amount: '2', unit: 'cups', name: 'basmati rice' },
    { amount: '600', unit: 'g', name: 'chicken' },
  ],
  steps: ['Marinate chicken.', 'Layer with rice and steam.'],
  notes: 'Rest 10 minutes before serving.',
  source: 'Family kitchen',
  collectionId: 'shelf-1',
  isFavorite: true,
  timesCooked: 3,
};

describe('share helpers', () => {
  it('strips local upload photo keys before sharing', () => {
    expect(sanitizePhotoKeyForSharing('upload_abc123')).toBe('none');
    expect(sanitizePhotoKeyForSharing('chicken_biryani')).toBe('chicken_biryani');
  });

  it('round-trips a recipe cleanly through a local share URL', () => {
    const url = buildLocalShareUrl(sampleRecipe, 'Ayesha');
    const hashPart = url.split('#shared=')[1];
    expect(hashPart).toBeTruthy();

    const decoded = decodeLocalSharePayload(hashPart);
    expect(decoded).not.toBeNull();
    expect(decoded?.title).toBe('Chicken Biryani');
    expect(decoded?.authorName).toBe('Ayesha');
    expect(decoded?.photoKey).toBe('none');
    expect(decoded?.ingredients).toHaveLength(2);
    expect(decoded?.steps).toHaveLength(2);
  });

  it('returns null for corrupted share payloads', () => {
    expect(decodeLocalSharePayload('not-valid-base64!!!')).toBeNull();
  });

  it('formats readable plain-text recipe summaries', () => {
    const text = buildReadableRecipeText(sampleRecipe, 'https://example.com/#share=123');
    expect(text).toContain('Chicken Biryani');
    expect(text).toContain('2 cups basmati rice');
    expect(text).toContain('View recipe: https://example.com/#share=123');
  });

  it('generates unique high-entropy share IDs compatible with Firestore rules', () => {
    const id1 = generateShareId();
    const id2 = generateShareId();
    expect(id1).not.toBe(id2);
    expect(id1.length).toBeGreaterThanOrEqual(35);
    expect(id1).toMatch(/^sh-[a-zA-Z0-9_-]+$/);
  });

  it('strips unsafe javascript: photo URLs from encoded share payloads', () => {
    const unsafeRecipe: Recipe = {
      ...sampleRecipe,
      photoUrl: 'javascript:alert(1)',
    };
    const url = buildLocalShareUrl(unsafeRecipe, 'Ayesha');
    const decoded = decodeLocalSharePayload(url.split('#shared=')[1]);
    expect(decoded?.photoUrl).toBe('');
  });
});
