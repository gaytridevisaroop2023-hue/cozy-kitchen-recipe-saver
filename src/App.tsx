import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  BookOpen,
  Heart,
  LogIn,
  LogOut,
  Plus,
  Search,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  RECIPE_CATEGORIES,
  type ActiveTab,
  type CardTone,
  type GroceryItem,
  type Recipe,
  type RecipeCategory,
  type RecipeCollection,
  type RecipeDraft,
  type UserProfile,
} from './types/recipe';
import {
  HERO_IMAGE_PATH,
  STARTER_RECIPES,
  buildGuestStarterRecipes,
} from './data/starterRecipes';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isQuotaError,
  testConnection,
} from './lib/firebase';
import { BLUEPRINT_LIMITS, isValidIdString } from './lib/scaling';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { RecipeCard } from './components/RecipeCard';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { RecipeEditorModal } from './components/RecipeEditorModal';
import { NotebooksView } from './components/NotebooksView';
import { GroceriesView } from './components/GroceriesView';

type SortOption = 'newest' | 'quickest' | 'title';

const GUEST_FAVS_KEY = 'cupboard_guest_favs_v1';
const GUEST_GROCERIES_KEY = 'cupboard_guest_groceries_v1';

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return 0;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function loadGuestGroceries(): GroceryItem[] {
  try {
    const raw = localStorage.getItem(GUEST_GROCERIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 60);
  } catch {
    return [];
  }
}

function loadGuestFavs(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(GUEST_FAVS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function RecipeBoxApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [cloudRecipes, setCloudRecipes] = useState<Recipe[]>([]);
  const [notebooks, setNotebooks] = useState<RecipeCollection[]>([]);
  const [cloudGroceries, setCloudGroceries] = useState<GroceryItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [guestFavs, setGuestFavs] = useState<Record<string, boolean>>(() => loadGuestFavs());
  const [guestGroceries, setGuestGroceries] = useState<GroceryItem[]>(() => loadGuestGroceries());

  const [activeTab, setActiveTab] = useState<ActiveTab>('recipes');
  const [selectedCategory, setSelectedCategory] = useState<RecipeCategory | 'All'>('All');
  const [selectedNotebookId, setSelectedNotebookId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [pendingDraftFromStarter, setPendingDraftFromStarter] = useState<Recipe | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [seedingStarters, setSeedingStarters] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3200);
  };

  // Initial Firestore connectivity probe
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setCloudRecipes([]);
        setNotebooks([]);
        setCloudGroceries([]);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Persist guest preferences locally only when signed out
  useEffect(() => {
    try {
      localStorage.setItem(GUEST_FAVS_KEY, JSON.stringify(guestFavs));
    } catch {
      // Ignore storage errors
    }
  }, [guestFavs]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_GROCERIES_KEY, JSON.stringify(guestGroceries));
    } catch {
      // Ignore storage errors
    }
  }, [guestGroceries]);

  // Load user profile once on sign-in (and create if missing)
  const uid = user?.uid ?? null;
  const userDisplayName = user?.displayName ?? '';
  const userEmailVerified = user?.emailVerified ?? false;

  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;

    const loadOrCreateProfile = async () => {
      const path = `users/${uid}/profile/info`;
      const ref = doc(db, 'users', uid, 'profile', 'info');
      try {
        const snap = await getDoc(ref);
        if (cancelled) return;
        if (snap.exists()) {
          const d = snap.data();
          setProfile({
            uid: String(d.uid || uid),
            displayName: String(d.displayName || userDisplayName || 'Home Cook'),
            unitSystem: d.unitSystem === 'metric' ? 'metric' : 'us',
            seededStarters: Boolean(d.seededStarters),
          });
        } else if (userEmailVerified) {
          const firstName = (userDisplayName || 'Home Cook').split(' ')[0].slice(0, 80);
          await setDoc(ref, {
            uid,
            displayName: firstName,
            unitSystem: 'us',
            seededStarters: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (!cancelled) {
            setProfile({
              uid,
              displayName: firstName,
              unitSystem: 'us',
              seededStarters: false,
            });
          }
        }
      } catch (error) {
        if (isQuotaError(error)) {
          showToast('Daily cloud limit reached. Your recipes will sync again tomorrow.');
          return;
        }
        handleFirestoreError(error, OperationType.GET, path);
      }
    };

    loadOrCreateProfile();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, userDisplayName, userEmailVerified]);

  // Real-time listeners for signed-in user's recipes, notebooks, and groceries
  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);

    const recipesPath = `users/${uid}/recipes`;
    const recipesQuery = query(
      collection(db, recipesPath),
      where('ownerId', '==', uid),
      limit(120)
    );
    const unsubRecipes = onSnapshot(
      recipesQuery,
      (snapshot) => {
        const items: Recipe[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId || uid),
            title: String(d.title || 'Untitled Recipe'),
            subtitle: String(d.subtitle || ''),
            category: d.category as RecipeCategory,
            prepMinutes: Number(d.prepMinutes || 0),
            cookMinutes: Number(d.cookMinutes || 0),
            servings: Number(d.servings || 1),
            difficulty: d.difficulty || 'Easy',
            photoKey: String(d.photoKey || 'none'),
            photoUrl: String(d.photoUrl || ''),
            cardTone: (d.cardTone as CardTone) || 'oat',
            ingredients: Array.isArray(d.ingredients) ? d.ingredients : [],
            steps: Array.isArray(d.steps) ? d.steps : [],
            notes: String(d.notes || ''),
            source: String(d.source || ''),
            collectionId: String(d.collectionId || ''),
            isFavorite: Boolean(d.isFavorite),
            timesCooked: Number(d.timesCooked || 0),
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          };
        });
        setCloudRecipes(items);
        setDataLoading(false);
      },
      (error) => {
        setDataLoading(false);
        if (isQuotaError(error)) {
          showToast('Daily cloud read limit reached. Please check back tomorrow.');
          return;
        }
        handleFirestoreError(error, OperationType.LIST, recipesPath);
      }
    );

    const notebooksPath = `users/${uid}/collections`;
    const notebooksQuery = query(
      collection(db, notebooksPath),
      where('ownerId', '==', uid),
      limit(40)
    );
    const unsubNotebooks = onSnapshot(
      notebooksQuery,
      (snapshot) => {
        const list: RecipeCollection[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId || uid),
            name: String(d.name || 'Untitled Notebook'),
            description: String(d.description || ''),
            tone: (d.tone as CardTone) || 'oat',
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          };
        });
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setNotebooks(list);
      },
      (error) => {
        if (isQuotaError(error)) return;
        handleFirestoreError(error, OperationType.LIST, notebooksPath);
      }
    );

    const groceriesPath = `users/${uid}/groceries`;
    const groceriesQuery = query(
      collection(db, groceriesPath),
      where('ownerId', '==', uid),
      limit(150)
    );
    const unsubGroceries = onSnapshot(
      groceriesQuery,
      (snapshot) => {
        const list: GroceryItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId || uid),
            label: String(d.label || ''),
            recipeTitle: String(d.recipeTitle || ''),
            checked: Boolean(d.checked),
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          };
        });
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setCloudGroceries(list);
      },
      (error) => {
        if (isQuotaError(error)) return;
        handleFirestoreError(error, OperationType.LIST, groceriesPath);
      }
    );

    return () => {
      unsubRecipes();
      unsubNotebooks();
      unsubGroceries();
    };
  }, [authReady, uid]);

  // Guest starter recipes (memoized so guests browse immediately)
  const guestRecipes = useMemo(() => {
    return buildGuestStarterRecipes().map((r) => ({
      ...r,
      isFavorite: guestFavs[r.id] !== undefined ? guestFavs[r.id] : r.isFavorite,
    }));
  }, [guestFavs]);

  const activeRecipes = uid ? cloudRecipes : guestRecipes;
  const activeGroceries = uid ? cloudGroceries : guestGroceries;
  const groceryUncheckedCount = activeGroceries.filter((g) => !g.checked).length;

  const notebookNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    notebooks.forEach((n) => {
      map[n.id] = n.name;
    });
    return map;
  }, [notebooks]);

  // Filtering + searching + sorting
  const visibleRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeRecipes.filter((r) => {
      if (activeTab === 'favorites' && !r.isFavorite) return false;
      if (selectedNotebookId && r.collectionId !== selectedNotebookId) return false;
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inSub = r.subtitle.toLowerCase().includes(q);
      const inCat = r.category.toLowerCase().includes(q);
      const inIng = r.ingredients.some((i) => i.name.toLowerCase().includes(q));
      return inTitle || inSub || inCat || inIng;
    });

    const sorted = [...list];
    if (sortBy === 'quickest') {
      sorted.sort(
        (a, b) => a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes)
      );
    } else if (sortBy === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      sorted.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
    }
    return sorted;
  }, [activeRecipes, activeTab, selectedNotebookId, selectedCategory, searchQuery, sortBy]);

  const selectedRecipe = useMemo(
    () => activeRecipes.find((r) => r.id === selectedRecipeId) ?? null,
    [activeRecipes, selectedRecipeId]
  );

  // ---------- Auth Handlers ----------
  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Welcome back to your recipe box.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Sign-in was interrupted. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSelectedRecipeId(null);
    setSelectedNotebookId(null);
    setActiveTab('recipes');
    showToast('Signed out. Showing starter recipes.');
  };

  // ---------- Starter Seeding (Explicit One-Click User Action) ----------
  const handleSeedStarters = async () => {
    if (!uid || seedingStarters) return;
    setSeedingStarters(true);
    const batch = writeBatch(db);
    try {
      for (const starter of STARTER_RECIPES) {
        const ref = doc(db, 'users', uid, 'recipes', starter.id);
        batch.set(ref, {
          ownerId: uid,
          title: starter.title,
          subtitle: starter.subtitle,
          category: starter.category,
          prepMinutes: starter.prepMinutes,
          cookMinutes: starter.cookMinutes,
          servings: starter.servings,
          difficulty: starter.difficulty,
          photoKey: starter.photoKey,
          photoUrl: starter.photoUrl,
          cardTone: starter.cardTone,
          ingredients: starter.ingredients,
          steps: starter.steps,
          notes: starter.notes,
          source: starter.source,
          collectionId: '',
          isFavorite: starter.isFavorite,
          timesCooked: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const profileRef = doc(db, 'users', uid, 'profile', 'info');
      if (profile) {
        batch.update(profileRef, {
          seededStarters: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(profileRef, {
          uid,
          displayName: (user?.displayName || 'Home Cook').split(' ')[0].slice(0, 80),
          unitSystem: 'us',
          seededStarters: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setProfile((prev) => (prev ? { ...prev, seededStarters: true } : prev));
      showToast('Added 6 cafe starter recipes to your box.');
    } catch (error) {
      if (isQuotaError(error)) {
        showToast('Daily write limit reached. Try again tomorrow.');
        return;
      }
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/recipes`);
    } finally {
      setSeedingStarters(false);
    }
  };

  // ---------- Recipe CRUD ----------
  const handleOpenAddRecipe = () => {
    if (!uid) {
      showToast('Sign in with Google to save your own recipes across devices.');
      handleSignIn();
      return;
    }
    setEditingRecipe(null);
    setPendingDraftFromStarter(null);
    setEditorOpen(true);
  };

  const handleSaveCopyToBox = (recipe: Recipe) => {
    if (!uid) {
      handleSignIn();
      return;
    }
    setSelectedRecipeId(null);
    setEditingRecipe(null);
    setPendingDraftFromStarter(recipe);
    setEditorOpen(true);
  };

  const handleSaveRecipe = async (draft: RecipeDraft, existingId?: string) => {
    if (!uid) return;
    const isUpdate = Boolean(existingId && isValidIdString(existingId));
    const recipeId = isUpdate ? existingId! : makeDocId('rec');
    const path = `users/${uid}/recipes/${recipeId}`;
    const ref = doc(db, 'users', uid, 'recipes', recipeId);

    try {
      if (isUpdate) {
        await updateDoc(ref, {
          ...draft,
          updatedAt: serverTimestamp(),
        });
        showToast('Recipe updated.');
      } else {
        await setDoc(ref, {
          ownerId: uid,
          ...draft,
          timesCooked: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Saved to your recipe box.');
      }
    } catch (error) {
      if (isQuotaError(error)) {
        showToast('Daily cloud limit reached.');
        throw error;
      }
      handleFirestoreError(
        error,
        isUpdate ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  };

  const handleDeleteRecipe = async (recipe: Recipe) => {
    if (!uid) return;
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'recipes', recipe.id));
      showToast('Recipe removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleToggleFavorite = async (recipe: Recipe) => {
    if (!uid) {
      setGuestFavs((prev) => ({ ...prev, [recipe.id]: !recipe.isFavorite }));
      return;
    }
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'recipes', recipe.id), {
        isFavorite: !recipe.isFavorite,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleMarkCooked = async (recipe: Recipe) => {
    if (!uid) {
      showToast('Sign in to track how often you make each dish.');
      return;
    }
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'recipes', recipe.id), {
        timesCooked: increment(1),
        updatedAt: serverTimestamp(),
      });
      showToast('Logged for today — hope it turned out delicious.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleAssignNotebook = async (recipe: Recipe, collectionId: string) => {
    if (!uid) return;
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'recipes', recipe.id), {
        collectionId,
        updatedAt: serverTimestamp(),
      });
      showToast(collectionId ? 'Moved to notebook.' : 'Removed from notebook.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  // ---------- Notebook CRUD ----------
  const handleCreateNotebook = async (data: {
    name: string;
    description: string;
    tone: CardTone;
  }) => {
    if (!uid) return;
    const id = makeDocId('nb');
    const path = `users/${uid}/collections/${id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'collections', id), {
        ownerId: uid,
        name: data.name,
        description: data.description,
        tone: data.tone,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Notebook created.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleDeleteNotebook = async (notebook: RecipeCollection) => {
    if (!uid) return;
    const path = `users/${uid}/collections/${notebook.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'collections', notebook.id));
      if (selectedNotebookId === notebook.id) setSelectedNotebookId(null);
      showToast('Notebook removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // ---------- Grocery CRUD ----------
  const handleAddGroceryItem = async (label: string, recipeTitle = '') => {
    const cleanLabel = label.trim().slice(0, BLUEPRINT_LIMITS.groceryLabelMax);
    if (!cleanLabel) return;
    if (!uid) {
      const next: GroceryItem = {
        id: makeDocId('gro'),
        ownerId: 'guest',
        label: cleanLabel,
        recipeTitle: recipeTitle.slice(0, 100),
        checked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setGuestGroceries((prev) => [next, ...prev]);
      return;
    }

    const id = makeDocId('gro');
    const path = `users/${uid}/groceries/${id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'groceries', id), {
        ownerId: uid,
        label: cleanLabel,
        recipeTitle: recipeTitle.slice(0, 100),
        checked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleAddIngredientsToGroceries = async (items: string[], recipeTitle: string) => {
    if (!uid) {
      const now = Date.now();
      const created: GroceryItem[] = items.slice(0, 40).map((label, idx) => ({
        id: makeDocId(`gro${idx}`),
        ownerId: 'guest',
        label: label.slice(0, BLUEPRINT_LIMITS.groceryLabelMax),
        recipeTitle: recipeTitle.slice(0, 100),
        checked: false,
        createdAt: now - idx,
        updatedAt: now - idx,
      }));
      setGuestGroceries((prev) => [...created, ...prev]);
      showToast(`Added ${created.length} items to your basket.`);
      return;
    }

    const batch = writeBatch(db);
    items.slice(0, 40).forEach((label) => {
      const id = makeDocId('gro');
      const ref = doc(db, 'users', uid, 'groceries', id);
      batch.set(ref, {
        ownerId: uid,
        label: label.slice(0, BLUEPRINT_LIMITS.groceryLabelMax),
        recipeTitle: recipeTitle.slice(0, 100),
        checked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      showToast(`Added ${items.length} items to your grocery list.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/groceries`);
    }
  };

  const handleToggleGroceryItem = async (item: GroceryItem) => {
    if (!uid) {
      setGuestGroceries((prev) =>
        prev.map((g) => (g.id === item.id ? { ...g, checked: !g.checked } : g))
      );
      return;
    }
    const path = `users/${uid}/groceries/${item.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'groceries', item.id), {
        checked: !item.checked,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteGroceryItem = async (item: GroceryItem) => {
    if (!uid) {
      setGuestGroceries((prev) => prev.filter((g) => g.id !== item.id));
      return;
    }
    const path = `users/${uid}/groceries/${item.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'groceries', item.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleClearCheckedGroceries = async () => {
    const checked = activeGroceries.filter((g) => g.checked);
    if (checked.length === 0) return;
    if (!uid) {
      setGuestGroceries((prev) => prev.filter((g) => !g.checked));
      return;
    }
    const batch = writeBatch(db);
    checked.forEach((item) => {
      batch.delete(doc(db, 'users', uid, 'groceries', item.id));
    });
    try {
      await batch.commit();
      showToast('Cleared checked items.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/groceries`);
    }
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab !== 'recipes') {
      setSelectedNotebookId(null);
    }
  };

  const activeNotebookName = selectedNotebookId ? notebookNameMap[selectedNotebookId] : null;
  const totalFavorites = activeRecipes.filter((r) => r.isFavorite).length;
  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Cozy evening';
  const cookFirstName = profile?.displayName || user?.displayName?.split(' ')[0] || 'friend';

  const handleMoodShortcut = (mood: 'quick' | 'bake' | 'sweet') => {
    setSelectedNotebookId(null);
    setActiveTab('recipes');
    setSearchQuery('');
    if (mood === 'quick') {
      setSelectedCategory('All');
      setSortBy('quickest');
    } else if (mood === 'bake') {
      setSelectedCategory('Baking');
      setSortBy('newest');
    } else {
      setSelectedCategory('Sweet');
      setSortBy('newest');
    }
    const grid = document.getElementById('recipe-shelf');
    if (grid) {
      grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream text-espresso">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onAddRecipe={handleOpenAddRecipe}
        groceryUncheckedCount={groceryUncheckedCount}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-24 md:pb-16 space-y-8">
        {/* Account & Sync Ribbon (warm, quiet, human) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-walnut-line/75 text-xs sm:text-[13px]">
          <div className="text-umber flex items-center gap-2 min-w-0">
            {uid ? (
              <span className="truncate">
                <span className="font-display-soft text-sm text-espresso">{timeGreeting}, {cookFirstName}.</span>
                <span className="hidden sm:inline text-muted"> · Your recipes stay safe across phone &amp; laptop.</span>
              </span>
            ) : (
              <span className="truncate">
                <span className="font-display-soft text-sm text-espresso">{timeGreeting}.</span>
                <span className="text-umber"> Pull up a chair—sign in whenever you’d like to save your own cards.</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {uid ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg text-umber hover:text-espresso hover:bg-oat transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-milk border border-walnut-line text-espresso font-medium hover:bg-oat transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 text-roast" />
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )}
          </div>
        </div>

        {/* ---------- RECIPES / FAVORITES VIEW ---------- */}
        {(activeTab === 'recipes' || activeTab === 'favorites') && (
          <>
            {/* Warm Editorial Hero */}
            {activeTab === 'recipes' && !selectedNotebookId && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch pt-1">
                <div className="lg:col-span-6 flex flex-col justify-center py-2 lg:py-4">
                  <div className="font-display-soft text-sm sm:text-[15px] text-roast mb-2.5">
                    From the kitchen counter
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold leading-[1.1] tracking-tight text-espresso text-balance mb-4">
                    Keep the recipes people always ask you for.
                  </h1>
                  <p className="text-[15px] sm:text-base text-umber leading-relaxed max-w-lg mb-6">
                    Whether it’s a scribbled card from a friend, a Sunday loaf, or a quick bowl of pasta—tuck it here, scale it for tonight’s table, and cook calmly without losing your place.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mb-6">
                    <button
                      type="button"
                      onClick={handleOpenAddRecipe}
                      className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {uid ? 'Write a recipe' : 'Start your recipe box'}
                    </button>

                    {uid && cloudRecipes.length === 0 && (
                      <button
                        type="button"
                        disabled={seedingStarters}
                        onClick={handleSeedStarters}
                        className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-oat hover:bg-walnut-line/80 text-espresso text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <BookOpen className="w-4 h-4 text-roast" />
                        {seedingStarters ? 'Adding...' : 'Add 6 cafe starters'}
                      </button>
                    )}

                    <span className="text-xs text-muted tabular-nums ml-1">
                      {activeRecipes.length} {activeRecipes.length === 1 ? 'dish' : 'dishes'} · {totalFavorites} {totalFavorites === 1 ? 'favorite' : 'favorites'}
                    </span>
                  </div>

                  {/* Working Mood Shortcuts */}
                  <div className="pt-4 border-t border-walnut-line/70 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-[13px]">
                    <span className="text-muted">In the mood for</span>
                    <button
                      type="button"
                      onClick={() => handleMoodShortcut('quick')}
                      className="font-medium text-espresso underline decoration-walnut-line underline-offset-4 hover:decoration-roast hover:text-roast transition-colors cursor-pointer"
                    >
                      Something quick
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoodShortcut('bake')}
                      className="font-medium text-espresso underline decoration-walnut-line underline-offset-4 hover:decoration-roast hover:text-roast transition-colors cursor-pointer"
                    >
                      A slow bake
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoodShortcut('sweet')}
                      className="font-medium text-espresso underline decoration-walnut-line underline-offset-4 hover:decoration-roast hover:text-roast transition-colors cursor-pointer"
                    >
                      Sweet with coffee
                    </button>
                  </div>
                </div>

                {/* Sunlit Printed Photo Frame */}
                <div className="lg:col-span-6 p-2.5 bg-milk border border-walnut-line rounded-[26px] shadow-[0_18px_40px_-24px_rgba(36,28,22,0.24)] flex">
                  <div className="relative w-full min-h-[240px] sm:min-h-[300px] lg:min-h-[360px] rounded-[18px] overflow-hidden bg-oat">
                    <img
                      src={HERO_IMAGE_PATH}
                      alt="Warm sunlit wooden cafe table with sourdough toast, oat latte, figs, and a handwritten recipe card"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Favorites or Notebook Header */}
            {(activeTab === 'favorites' || activeNotebookName) && (
              <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-walnut-line">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
                    {activeTab === 'favorites' ? 'Saved Favorites' : activeNotebookName}
                  </h1>
                  <p className="text-sm text-umber mt-1 tabular-nums">
                    {visibleRecipes.length} {visibleRecipes.length === 1 ? 'recipe' : 'recipes'}
                  </p>
                </div>
                {activeNotebookName && (
                  <button
                    type="button"
                    onClick={() => setSelectedNotebookId(null)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-oat text-espresso text-xs font-medium cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Show all recipes
                  </button>
                )}
              </div>
            )}

            {/* Workspace Toolbar: Search, Category Filters, Sort */}
            <section id="recipe-shelf" className="space-y-4 scroll-mt-20">
              <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find a dish or ingredient..."
                    aria-label="Find a dish or ingredient"
                    className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-espresso cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <label htmlFor="sort-recipes" className="text-xs text-muted whitespace-nowrap">
                    Show
                  </label>
                  <select
                    id="sort-recipes"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="min-h-[42px] px-3 rounded-xl bg-milk border border-walnut-line text-sm text-espresso cursor-pointer"
                  >
                    <option value="newest">Newest first</option>
                    <option value="quickest">Quickest first</option>
                    <option value="title">A to Z</option>
                  </select>
                </div>
              </div>

              {/* Interactive Category Filter Strip */}
              <div
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
                role="tablist"
                aria-label="Filter by category"
              >
                {(['All', ...RECIPE_CATEGORIES] as const).map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-espresso-btn text-milk'
                          : 'bg-oat/80 text-umber hover:bg-walnut-line/70 hover:text-espresso'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Recipe Card Grid */}
            {dataLoading && uid ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-milk border border-walnut-line rounded-2xl overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-oat" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-24 bg-oat rounded" />
                      <div className="h-5 w-3/4 bg-oat rounded" />
                      <div className="h-3 w-full bg-oat rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleRecipes.length === 0 ? (
              <div className="py-16 px-6 rounded-2xl bg-milk border border-walnut-line text-center space-y-4">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-oat flex items-center justify-center text-muted">
                  {activeTab === 'favorites' ? (
                    <Heart className="w-5 h-5" />
                  ) : (
                    <UtensilsCrossed className="w-5 h-5" />
                  )}
                </div>

                <div>
                  <h2 className="font-display text-xl font-semibold text-espresso mb-1.5">
                    {activeRecipes.length === 0 && uid
                      ? 'Your recipe box is empty'
                      : activeTab === 'favorites' && totalFavorites === 0
                        ? 'No favorites saved yet'
                        : 'No matching recipes'}
                  </h2>
                  <p className="text-sm text-umber max-w-md mx-auto">
                    {activeRecipes.length === 0 && uid
                      ? 'Write your first recipe from scratch, or add our 6 cozy cafe starter recipes to begin.'
                      : activeTab === 'favorites' && totalFavorites === 0
                        ? 'Tap the heart on any dish you love to keep it close at hand.'
                        : 'Try clearing your search or choosing another category.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  {activeRecipes.length === 0 && uid ? (
                    <>
                      <button
                        type="button"
                        onClick={handleOpenAddRecipe}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-espresso-btn text-milk text-sm font-medium cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add your first recipe
                      </button>
                      <button
                        type="button"
                        disabled={seedingStarters}
                        onClick={handleSeedStarters}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-oat hover:bg-walnut-line/80 text-espresso text-sm font-medium cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-roast" />
                        {seedingStarters ? 'Adding...' : 'Add 6 cafe starters'}
                      </button>
                    </>
                  ) : (
                    (searchQuery || selectedCategory !== 'All') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('All');
                        }}
                        className="min-h-[42px] px-4 rounded-xl bg-oat text-espresso text-sm font-medium cursor-pointer"
                      >
                        Reset filters
                      </button>
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    notebookName={recipe.collectionId ? notebookNameMap[recipe.collectionId] : undefined}
                    onOpen={(r) => setSelectedRecipeId(r.id)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* ---------- NOTEBOOKS VIEW ---------- */}
        {activeTab === 'notebooks' && (
          <NotebooksView
            notebooks={notebooks}
            recipes={activeRecipes}
            isSignedIn={Boolean(uid)}
            onSignIn={handleSignIn}
            onCreateNotebook={handleCreateNotebook}
            onDeleteNotebook={handleDeleteNotebook}
            onOpenNotebook={(collectionId) => {
              setSelectedNotebookId(collectionId);
              setSelectedCategory('All');
              setActiveTab('recipes');
            }}
          />
        )}

        {/* ---------- GROCERIES VIEW ---------- */}
        {activeTab === 'groceries' && (
          <GroceriesView
            items={activeGroceries}
            onAddItem={(label) => handleAddGroceryItem(label)}
            onToggleItem={handleToggleGroceryItem}
            onDeleteItem={handleDeleteGroceryItem}
            onClearChecked={handleClearCheckedGroceries}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden md:block border-t border-walnut-line bg-cream py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center justify-between text-xs text-muted">
          <span className="font-display text-sm text-espresso font-medium">
            Cupboard &amp; Crumb
          </span>
          <span>Made for slow mornings, warm kitchens, and well-worn recipes.</span>
        </div>
      </footer>

      {/* Recipe Reader Modal */}
      {selectedRecipe && (
        <RecipeDetailModal
          recipe={selectedRecipe}
          notebooks={notebooks}
          canEdit={Boolean(uid && !selectedRecipe.isStarter)}
          onClose={() => setSelectedRecipeId(null)}
          onEdit={(r) => {
            setSelectedRecipeId(null);
            setEditingRecipe(r);
            setPendingDraftFromStarter(null);
            setEditorOpen(true);
          }}
          onDelete={handleDeleteRecipe}
          onToggleFavorite={handleToggleFavorite}
          onMarkCooked={handleMarkCooked}
          onAssignNotebook={handleAssignNotebook}
          onAddIngredientsToGroceries={handleAddIngredientsToGroceries}
          onSaveCopyToBox={handleSaveCopyToBox}
        />
      )}

      {/* Recipe Creator / Editor Modal */}
      {editorOpen && (
        <RecipeEditorModal
          initialRecipe={editingRecipe ?? pendingDraftFromStarter}
          notebooks={notebooks}
          onClose={() => {
            setEditorOpen(false);
            setEditingRecipe(null);
            setPendingDraftFromStarter(null);
          }}
          onSave={(draft) => handleSaveRecipe(draft, editingRecipe?.id)}
        />
      )}

      {/* Transient Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-espresso text-milk text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RecipeBoxApp />
    </ErrorBoundary>
  );
}
