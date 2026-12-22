import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'demo-cupboard-crumb';
const VALID_SHARE_ID = 'sh-0123456789abcdef0123456789abcdef';

function makeIngredient(index: number) {
  return {
    amount: '1',
    unit: 'cup',
    name: `ingredient ${index}`,
  };
}

function makeStep(index: number) {
  return `Step ${index}: stir gently and simmer.`;
}

function makeValidRecipe(ownerId: string, overrides: Record<string, unknown> = {}) {
  return {
    ownerId,
    title: 'Weeknight Dal',
    subtitle: 'Warm spiced red lentils.',
    category: 'Dinner',
    prepMinutes: 10,
    cookMinutes: 25,
    servings: 4,
    difficulty: 'Easy',
    photoKey: 'none',
    photoUrl: '',
    cardTone: 'honey',
    ingredients: [makeIngredient(0), makeIngredient(1)],
    steps: [makeStep(0), makeStep(1)],
    notes: 'Serve with steamed rice.',
    source: 'Home',
    collectionId: '',
    isFavorite: false,
    timesCooked: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function makeValidSharedRecipe(
  ownerId: string,
  sourceRecipeId: string,
  overrides: Record<string, unknown> = {}
) {
  return {
    ownerId,
    sourceRecipeId,
    authorName: 'Maya',
    title: 'Weeknight Dal',
    subtitle: 'Warm spiced red lentils.',
    category: 'Dinner',
    prepMinutes: 10,
    cookMinutes: 25,
    servings: 4,
    difficulty: 'Easy',
    photoKey: 'none',
    photoUrl: '',
    cardTone: 'honey',
    ingredients: [makeIngredient(0), makeIngredient(1)],
    steps: [makeStep(0), makeStep(1)],
    notes: 'Serve with steamed rice.',
    source: 'Home',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8'),
    },
    storage: {
      rules: fs.readFileSync(path.resolve(process.cwd(), 'storage.rules'), 'utf8'),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('Firestore Emulator security rules', () => {
  it('prevents User A from reading, listing, creating, updating, or deleting User B private data', async () => {
    const userB = testEnv.authenticatedContext('userB', {
      email: 'userb@example.com',
      email_verified: true,
    });
    const userA = testEnv.authenticatedContext('userA', {
      email: 'usera@example.com',
      email_verified: true,
    });
    const unauth = testEnv.unauthenticatedContext();

    const bDb = userB.firestore();
    const aDb = userA.firestore();
    const anonDb = unauth.firestore();

    // Seed User B's private documents
    await assertSucceeds(
      setDoc(doc(bDb, 'users/userB/profile/info'), {
        uid: 'userB',
        displayName: 'Chef B',
        unitSystem: 'metric',
        seededStarters: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(doc(bDb, 'users/userB/collections/colB'), {
        ownerId: 'userB',
        name: 'Family Favorites',
        description: 'Private shelf',
        tone: 'oat',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(doc(bDb, 'users/userB/recipes/recB'), makeValidRecipe('userB', { collectionId: 'colB' }))
    );
    await assertSucceeds(
      setDoc(doc(bDb, 'users/userB/groceries/itemB'), {
        ownerId: 'userB',
        label: '2 cups red lentils',
        recipeTitle: 'Weeknight Dal',
        checked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(doc(bDb, 'users/userB/meta/workspace'), {
        ownerId: 'userB',
        mealPlan: { 'Monday:Dinner': 'recB' },
        recentRecipeIds: ['recB'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(doc(bDb, 'users/userB/reviews/revB'), {
        ownerId: 'userB',
        recipeId: 'recB',
        rating: 5,
        comment: 'Delicious',
        authorName: 'Chef B',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // User A cannot get or list any of User B's private data
    await assertFails(getDoc(doc(aDb, 'users/userB/profile/info')));
    await assertFails(getDoc(doc(aDb, 'users/userB/recipes/recB')));
    await assertFails(getDocs(query(collection(aDb, 'users/userB/recipes'), where('ownerId', '==', 'userB'))));
    await assertFails(getDoc(doc(aDb, 'users/userB/collections/colB')));
    await assertFails(getDocs(query(collection(aDb, 'users/userB/collections'), where('ownerId', '==', 'userB'))));
    await assertFails(getDoc(doc(aDb, 'users/userB/groceries/itemB')));
    await assertFails(getDocs(query(collection(aDb, 'users/userB/groceries'), where('ownerId', '==', 'userB'))));
    await assertFails(getDoc(doc(aDb, 'users/userB/meta/workspace')));
    await assertFails(getDoc(doc(aDb, 'users/userB/reviews/revB')));
    await assertFails(getDocs(query(collection(aDb, 'users/userB/reviews'), where('ownerId', '==', 'userB'))));

    // User A cannot modify or delete User B's private data
    await assertFails(
      setDoc(doc(aDb, 'users/userB/recipes/injected'), makeValidRecipe('userB'))
    );
    await assertFails(
      updateDoc(doc(aDb, 'users/userB/recipes/recB'), {
        isFavorite: true,
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(aDb, 'users/userB/recipes/recB')));
    await assertFails(deleteDoc(doc(aDb, 'users/userB/collections/colB')));
    await assertFails(deleteDoc(doc(aDb, 'users/userB/groceries/itemB')));

    // Unauthenticated users cannot read or write private data either
    await assertFails(getDoc(doc(anonDb, 'users/userB/recipes/recB')));
    await assertFails(deleteDoc(doc(anonDb, 'users/userB/recipes/recB')));
  });

  it('rejects all writes from unverified users', async () => {
    const unverified = testEnv.authenticatedContext('userU', {
      email: 'unverified@example.com',
      email_verified: false,
    });
    const db = unverified.firestore();

    await assertFails(
      setDoc(doc(db, 'users/userU/profile/info'), {
        uid: 'userU',
        displayName: 'Unverified',
        unitSystem: 'us',
        seededStarters: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(setDoc(doc(db, 'users/userU/recipes/rec1'), makeValidRecipe('userU')));
    await assertFails(
      setDoc(doc(db, 'users/userU/collections/col1'), {
        ownerId: 'userU',
        name: 'Drafts',
        description: '',
        tone: 'oat',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users/userU/groceries/item1'), {
        ownerId: 'userU',
        label: '1 loaf bread',
        recipeTitle: '',
        checked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users/userU/meta/workspace'), {
        ownerId: 'userU',
        mealPlan: {},
        recentRecipeIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      setDoc(doc(db, `sharedRecipes/${VALID_SHARE_ID}`), makeValidSharedRecipe('userU', 'rec1'))
    );
  });

  it('validates every ingredient and every cooking step beyond index 0', async () => {
    const userA = testEnv.authenticatedContext('userA', {
      email: 'usera@example.com',
      email_verified: true,
    });
    const db = userA.firestore();

    // Valid ingredient 0, invalid ingredient 1 (extra shadow field)
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/bad-ing-shadow'),
        makeValidRecipe('userA', {
          ingredients: [
            makeIngredient(0),
            { amount: '1', unit: 'tsp', name: 'salt', evil: true },
          ],
        })
      )
    );

    // Valid ingredient 0, invalid ingredient 1 (empty name)
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/bad-ing-empty'),
        makeValidRecipe('userA', {
          ingredients: [makeIngredient(0), { amount: '1', unit: 'tsp', name: '' }],
        })
      )
    );

    // Valid ingredient 0, invalid ingredient 1 (non-string amount)
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/bad-ing-type'),
        makeValidRecipe('userA', {
          ingredients: [makeIngredient(0), { amount: 2, unit: 'tbsp', name: 'oil' }],
        })
      )
    );

    // Valid ingredients 0..38, invalid ingredient 39 (last allowed slot)
    const badLastIngredients = Array.from({ length: 40 }, (_, i) =>
      i === 39 ? { amount: '1', unit: 'pinch', name: 'x'.repeat(121) } : makeIngredient(i)
    );
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/bad-ing-39'),
        makeValidRecipe('userA', { ingredients: badLastIngredients })
      )
    );

    // Oversized ingredient list (> 40)
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/too-many-ings'),
        makeValidRecipe('userA', {
          ingredients: Array.from({ length: 41 }, (_, i) => makeIngredient(i)),
        })
      )
    );

    // Valid step 0, invalid step 1 (empty string)
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/bad-step-empty'),
        makeValidRecipe('userA', { steps: [makeStep(0), ''] })
      )
    );

    // Valid step 0, invalid step 1 (non-string)
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/bad-step-type'),
        makeValidRecipe('userA', { steps: [makeStep(0), 42] })
      )
    );

    // Valid steps 0..28, invalid step 29 (over 600 chars)
    const badLastSteps = Array.from({ length: 30 }, (_, i) =>
      i === 29 ? 'a'.repeat(601) : makeStep(i)
    );
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/bad-step-29'),
        makeValidRecipe('userA', { steps: badLastSteps })
      )
    );

    // Oversized step list (> 30)
    await assertFails(
      setDoc(
        doc(db, 'users/userA/recipes/too-many-steps'),
        makeValidRecipe('userA', {
          steps: Array.from({ length: 31 }, (_, i) => makeStep(i)),
        })
      )
    );

    // Max-size valid recipe (40 ingredients + 30 steps) succeeds
    await assertSucceeds(
      setDoc(
        doc(db, 'users/userA/recipes/max-valid'),
        makeValidRecipe('userA', {
          ingredients: Array.from({ length: 40 }, (_, i) => makeIngredient(i)),
          steps: Array.from({ length: 30 }, (_, i) => makeStep(i)),
        })
      )
    );
  });

  it('prevents shared recipe links from exposing private collections or private fields', async () => {
    const userA = testEnv.authenticatedContext('userA', {
      email: 'usera@example.com',
      email_verified: true,
    });
    const userB = testEnv.authenticatedContext('userB', {
      email: 'userb@example.com',
      email_verified: true,
    });
    const unauth = testEnv.unauthenticatedContext();

    const aDb = userA.firestore();
    const bDb = userB.firestore();
    const anonDb = unauth.firestore();

    await assertSucceeds(
      setDoc(doc(aDb, 'users/userA/collections/secretShelf'), {
        ownerId: 'userA',
        name: 'Secret Family Book',
        description: 'Private',
        tone: 'linen',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      setDoc(
        doc(aDb, 'users/userA/recipes/recA'),
        makeValidRecipe('userA', { collectionId: 'secretShelf', isFavorite: true })
      )
    );

    // Reject upload_* photoKey in sharedRecipes
    await assertFails(
      setDoc(
        doc(aDb, `sharedRecipes/${VALID_SHARE_ID}`),
        makeValidSharedRecipe('userA', 'recA', { photoKey: 'upload_private_123' })
      )
    );

    // Reject private fields (collectionId, isFavorite) in sharedRecipes
    await assertFails(
      setDoc(
        doc(aDb, `sharedRecipes/${VALID_SHARE_ID}`),
        makeValidSharedRecipe('userA', 'recA', { collectionId: 'secretShelf' })
      )
    );

    // Reject short shareId
    await assertFails(
      setDoc(doc(aDb, 'sharedRecipes/short1'), makeValidSharedRecipe('userA', 'recA'))
    );

    // Reject invalid non-first ingredient in sharedRecipes
    await assertFails(
      setDoc(
        doc(aDb, `sharedRecipes/${VALID_SHARE_ID}`),
        makeValidSharedRecipe('userA', 'recA', {
          ingredients: [makeIngredient(0), { amount: '1', unit: 'cup', name: '' }],
        })
      )
    );

    // Valid share link succeeds
    await assertSucceeds(
      setDoc(
        doc(aDb, `sharedRecipes/${VALID_SHARE_ID}`),
        makeValidSharedRecipe('userA', 'recA')
      )
    );

    // Public viewer can read only the exact shared recipe ID, not list or access private collections
    await assertSucceeds(getDoc(doc(anonDb, `sharedRecipes/${VALID_SHARE_ID}`)));
    await assertFails(getDocs(collection(anonDb, 'sharedRecipes')));
    await assertFails(getDoc(doc(anonDb, 'users/userA/collections/secretShelf')));
    await assertFails(getDoc(doc(anonDb, 'users/userA/recipes/recA')));

    // User B cannot list User A's shares or delete/update User A's share
    await assertFails(
      getDocs(query(collection(bDb, 'sharedRecipes'), where('ownerId', '==', 'userA')))
    );
    await assertFails(deleteDoc(doc(bDb, `sharedRecipes/${VALID_SHARE_ID}`)));

    // Owner A can list and delete own shares
    await assertSucceeds(
      getDocs(query(collection(aDb, 'sharedRecipes'), where('ownerId', '==', 'userA')))
    );
    await assertSucceeds(deleteDoc(doc(aDb, `sharedRecipes/${VALID_SHARE_ID}`)));
  });
});

describe('Firebase Storage Emulator security rules', () => {
  const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

  it('rejects unauthorized image uploads, reads, listings, and deletions', async () => {
    const userA = testEnv.authenticatedContext('userA', {
      email: 'usera@example.com',
      email_verified: true,
    });
    const userB = testEnv.authenticatedContext('userB', {
      email: 'userb@example.com',
      email_verified: true,
    });
    const unverifiedA = testEnv.authenticatedContext('userA', {
      email: 'usera@example.com',
      email_verified: false,
    });
    const unauth = testEnv.unauthenticatedContext();

    const aPath = 'users/userA/recipes/dish_1.jpg';

    // Owner A can upload valid JPEG, get, and list
    await assertSucceeds(
      uploadBytes(ref(userA.storage(), aPath), validJpeg, { contentType: 'image/jpeg' })
    );
    await assertSucceeds(getBytes(ref(userA.storage(), aPath)));
    await assertSucceeds(listAll(ref(userA.storage(), 'users/userA/recipes')));

    // Unauthenticated & User B cannot get (without download token), list, upload, or delete
    await assertFails(getBytes(ref(unauth.storage(), aPath)));
    await assertFails(listAll(ref(unauth.storage(), 'users/userA/recipes')));
    await assertFails(
      uploadBytes(ref(unauth.storage(), 'users/userA/recipes/anon.jpg'), validJpeg, {
        contentType: 'image/jpeg',
      })
    );
    await assertFails(deleteObject(ref(unauth.storage(), aPath)));

    await assertFails(getBytes(ref(userB.storage(), aPath)));
    await assertFails(listAll(ref(userB.storage(), 'users/userA/recipes')));
    await assertFails(
      uploadBytes(ref(userB.storage(), 'users/userA/recipes/spoof.jpg'), validJpeg, {
        contentType: 'image/jpeg',
      })
    );
    await assertFails(deleteObject(ref(userB.storage(), aPath)));

    // Unverified User A cannot list, upload, or delete
    await assertFails(listAll(ref(unverifiedA.storage(), 'users/userA/recipes')));
    await assertFails(
      uploadBytes(ref(unverifiedA.storage(), 'users/userA/recipes/unv.jpg'), validJpeg, {
        contentType: 'image/jpeg',
      })
    );
    await assertFails(deleteObject(ref(unverifiedA.storage(), aPath)));

    // Verified User A cannot upload disallowed content type, bad filename, empty file, or >5MB file
    await assertFails(
      uploadBytes(ref(userA.storage(), 'users/userA/recipes/bad.jpg'), new Uint8Array([1, 2, 3]), {
        contentType: 'image/svg+xml',
      })
    );
    await assertFails(
      uploadBytes(ref(userA.storage(), 'users/userA/recipes/bad.exe'), validJpeg, {
        contentType: 'image/jpeg',
      })
    );
    await assertFails(
      uploadBytes(ref(userA.storage(), 'users/userA/recipes/empty.jpg'), new Uint8Array([]), {
        contentType: 'image/jpeg',
      })
    );
    await assertFails(
      uploadBytes(
        ref(userA.storage(), 'users/userA/recipes/huge.jpg'),
        new Uint8Array(5 * 1024 * 1024 + 1),
        { contentType: 'image/jpeg' }
      )
    );

    // Verified User A can delete own image
    await assertSucceeds(deleteObject(ref(userA.storage(), aPath)));
  });
});
