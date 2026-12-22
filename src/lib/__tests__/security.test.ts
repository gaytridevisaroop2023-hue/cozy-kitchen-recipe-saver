import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { buildLocalShareUrl, decodeLocalSharePayload } from '../share';
import type { Recipe } from '../../types/recipe';

vi.mock('firebase/app', () => ({
  initializeApp: () => ({}),
}));
vi.mock('firebase/auth', () => ({
  browserLocalPersistence: {},
  GoogleAuthProvider: class {
    setCustomParameters() {}
  },
  setPersistence: () => Promise.resolve(),
  getAuth: () => ({
    currentUser: {
      uid: 'uid-test-123',
      email: 'private-cook@example.com',
      emailVerified: true,
      isAnonymous: false,
      tenantId: null,
      providerData: [{ providerId: 'google.com', email: 'private-cook@example.com' }],
    },
  }),
}));
vi.mock('firebase/firestore', () => ({
  doc: () => ({}),
  getDocFromServer: () => Promise.resolve({}),
  getFirestore: () => ({}),
  initializeFirestore: () => ({}),
}));
vi.mock('firebase/storage', () => ({
  getStorage: () => ({}),
}));

describe('Firestore and Storage security rule invariants', () => {
  const firestoreRules = fs.readFileSync(
    path.resolve(process.cwd(), 'firestore.rules'),
    'utf8'
  );
  const storageRules = fs.readFileSync(
    path.resolve(process.cwd(), 'storage.rules'),
    'utf8'
  );

  it('starts with a default deny-all catch-all rule', () => {
    expect(firestoreRules).toMatch(
      /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/
    );
    expect(storageRules).toMatch(
      /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/
    );
  });

  it('scopes all private user subcollections to owner-only reads and verified-owner writes', () => {
    for (const block of [
      '/users/{userId}/profile/{profileId}',
      '/users/{userId}/recipes/{recipeId}',
      '/users/{userId}/collections/{collectionId}',
      '/users/{userId}/groceries/{itemId}',
      '/users/{userId}/meta/{metaId}',
      '/users/{userId}/reviews/{reviewId}',
    ]) {
      const idx = firestoreRules.indexOf(`match ${block}`);
      expect(idx).toBeGreaterThan(-1);
      const nextIdx = firestoreRules.indexOf('\n    match ', idx + 1);
      const section = firestoreRules.slice(idx, nextIdx === -1 ? firestoreRules.length : nextIdx);
      expect(section).toMatch(/allow get:.*isOwner\(userId\)/);
      expect(section).toMatch(/allow list:\s*if\s*(false;|isOwner\(userId\) && existing\(\)\.ownerId == request\.auth\.uid;)/);
      expect(section).toMatch(/allow create:\s*if isVerified\(\)/);
      expect(section).toMatch(/allow update:\s*if isVerified\(\)/);
      expect(section).toMatch(/allow delete:\s*if isVerified\(\)/);
      expect(section).toMatch(/incoming\(\)\.updatedAt == request\.time/);
    }
  });

  it('hardens sharedRecipes against short IDs, non-owner listing, spoofing, and upload_* keys', () => {
    expect(firestoreRules).toMatch(/function isValidShareId\(id\)\s*\{[\s\S]*?id\.size\(\) >= 16/);
    expect(firestoreRules).toMatch(/!data\.photoKey\.matches\('\^upload_\.\*'\)/);

    const idx = firestoreRules.indexOf('match /sharedRecipes/{shareId}');
    expect(idx).toBeGreaterThan(-1);
    const section = firestoreRules.slice(idx);
    expect(section).toMatch(/allow get:\s*if isValidShareId\(shareId\);/);
    expect(section).toMatch(/allow list:\s*if isSignedIn\(\) && existing\(\)\.ownerId == request\.auth\.uid;/);
    expect(section).toMatch(/allow create:[\s\S]*?isVerified\(\) && isValidShareId\(shareId\)[\s\S]*?exists\(/);
    expect(section).toMatch(/allow delete:\s*if isVerified\(\) && isValidShareId\(shareId\) && isOwner\(existing\(\)\.ownerId\);/);
  });

  it('validates every ingredient (0..39) and every cooking step (0..29) in Firestore rules', () => {
    expect(firestoreRules).toMatch(/function isValidIngredients0To9\(items, size\)/);
    expect(firestoreRules).toMatch(/function isValidIngredients10To19\(items, size\)/);
    expect(firestoreRules).toMatch(/function isValidIngredients20To29\(items, size\)/);
    expect(firestoreRules).toMatch(/function isValidIngredients30To39\(items, size\)/);
    expect(firestoreRules).toMatch(/isValidIngredient\(items\[39\]\)/);
    expect(firestoreRules).toMatch(/function isValidSteps0To9\(steps, size\)/);
    expect(firestoreRules).toMatch(/function isValidSteps10To19\(steps, size\)/);
    expect(firestoreRules).toMatch(/function isValidSteps20To29\(steps, size\)/);
    expect(firestoreRules).toMatch(/isValidStep\(steps\[29\]\)/);
  });

  it('restricts Storage reads, listing, uploads, and deletes to owners with size/type limits', () => {
    expect(storageRules).not.toMatch(/allow get:\s*if true;/);
    expect(storageRules).toMatch(/allow get:\s*if request\.auth != null[\s\S]*?request\.auth\.uid == userId;/);
    expect(storageRules).toMatch(/allow list:[\s\S]*?request\.auth\.uid == userId[\s\S]*?email_verified == true/);
    expect(storageRules).toMatch(/allow create, update:[\s\S]*?5 \* 1024 \* 1024[\s\S]*?image\/\(jpeg\|png\|webp\)/);
    expect(storageRules).toMatch(/allow delete:[\s\S]*?request\.auth\.uid == userId[\s\S]*?email_verified == true/);
  });
});

describe('Privacy protection for shared links and error logs', () => {
  it('excludes private account fields and local upload keys from shared recipe payloads', () => {
    const privateRecipe: Recipe = {
      id: 'rec-private-99',
      ownerId: 'uid-owner-secret',
      title: 'Sunday Dal',
      subtitle: 'Comforting spiced lentils',
      category: 'Dinner',
      prepMinutes: 10,
      cookMinutes: 30,
      servings: 4,
      difficulty: 'Easy',
      photoKey: 'upload_private_device_photo',
      photoUrl: '',
      cardTone: 'honey',
      ingredients: [{ amount: '1', unit: 'cup', name: 'yellow lentils' }],
      steps: ['Simmer until creamy.'],
      notes: 'Family note',
      source: 'Home',
      collectionId: 'col-private-shelf',
      isFavorite: true,
      timesCooked: 12,
    };

    const url = buildLocalShareUrl(privateRecipe, 'Maya');
    const encoded = url.split('#shared=')[1];
    expect(encoded).not.toContain('uid-owner-secret');
    expect(encoded).not.toContain('col-private-shelf');
    expect(encoded).not.toContain('upload_private_device_photo');

    const decoded = decodeLocalSharePayload(encoded);
    const decodedRecord = decoded as unknown as Record<string, unknown>;
    expect(decoded?.ownerId).toBe('');
    expect(decoded?.sourceRecipeId).toBe('');
    expect(decodedRecord.collectionId).toBe('');
    expect(decodedRecord.isFavorite).toBe(false);
    expect(decoded?.photoKey).toBe('none');
  });

  it('redacts user email addresses in structured Firestore error logs', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { handleFirestoreError, OperationType } = await import('../firebase');
      expect(() =>
        handleFirestoreError(
          new Error('Missing or insufficient permissions.'),
          OperationType.GET,
          'users/uid-other/recipes/rec-1'
        )
      ).toThrow();

      expect(consoleSpy).toHaveBeenCalledTimes(1);
      const logged = String(consoleSpy.mock.calls[0]?.[1] ?? '');
      expect(logged).not.toContain('private-cook@example.com');
      expect(logged).toContain('[redacted]');
      expect(logged).toContain('users/uid-other/recipes/rec-1');
    } finally {
      consoleSpy.mockRestore();
    }
  });
});
