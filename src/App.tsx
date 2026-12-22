import { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  updateProfile,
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
  CloudUpload,
  Heart,
  LogIn,
  LogOut,
  MailWarning,
  Plus,
  RefreshCw,
  Search,
  User as UserIcon,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  MEAL_SLOTS,
  RECIPE_CATEGORIES,
  WEEK_DAYS,
  formatDifficultyLabel,
  normalizeCategory,
  type ActiveTab,
  type CardTone,
  type GroceryItem,
  type MealPlan,
  type MealSlot,
  type Recipe,
  type RecipeCategory,
  type RecipeCollection,
  type RecipeDraft,
  type RecipeReview,
  type ReviewSummary,
  type SharedRecipe,
  type UnitSystem,
  type UserProfile,
  type WeekDay,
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
  getFriendlyAuthError,
  handleFirestoreError,
  isQuotaError,
  testConnection,
} from './lib/firebase';
import { deleteCloudRecipeImage, deleteUploadedPhoto } from './lib/imageStore';
import {
  DIETARY_FILTERS,
  matchesAllDietaryFilters,
  type DietaryFilter,
} from './lib/dietary';
import {
  BLUEPRINT_LIMITS,
  formatIngredientLine,
  formatMinutes,
  isSafePhotoUrl,
  isValidIdString,
} from './lib/scaling';
import {
  STARTER_GROCERY_ITEMS,
  analyzeRecipeIngredients,
  buildGuestStarterGroceries,
  computeGroceryMerge,
  consolidateGroceryList,
  countCombinableDuplicates,
  formatGroceryLabel,
  parsePantryTerms,
  type RecipeIngredientAnalysis,
} from './lib/grocery';
import {
  buildCloudShareUrl,
  decodeLocalSharePayload,
  generateShareId,
  sanitizePhotoKeyForSharing,
} from './lib/share';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { RecipeCard, type CardMatchSummary } from './components/RecipeCard';
import { RecipeDetailView } from './components/RecipeDetailView';
import { RecipeEditorModal } from './components/RecipeEditorModal';
import { NotebooksView } from './components/NotebooksView';
import { MealPlannerView } from './components/MealPlannerView';
import { GroceriesView } from './components/GroceriesView';
import { RecipePhoto } from './components/RecipePhoto';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { ProfileModal } from './components/ProfileModal';
import { ShareRecipeModal } from './components/ShareRecipeModal';
import { SharedRecipeView } from './components/SharedRecipeView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type SortOption = 'newest' | 'oldest' | 'quickest' | 'title' | 'most-cooked' | 'highest-rated';

const GUEST_RECIPES_KEY = 'cupboard_guest_recipes_v3';
const LEGACY_GUEST_RECIPES_KEY = 'cupboard_guest_recipes_v2';
const GUEST_STARTER_BACKFILL_KEY = 'cupboard_starters_added_v6';
const GUEST_NOTEBOOKS_KEY = 'cupboard_guest_notebooks_v2';
const GUEST_GROCERIES_KEY = 'cupboard_guest_groceries_v3';
const LEGACY_GUEST_GROCERIES_KEY = 'cupboard_guest_groceries_v2';
const GUEST_REVIEWS_KEY = 'cupboard_guest_reviews_v1';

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

function loadGuestRecipes(): Recipe[] {
  try {
    const raw = localStorage.getItem(GUEST_RECIPES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const starterPhotoById = Object.fromEntries(
          STARTER_RECIPES.map((s) => [s.id, s.photoKey])
        );
        const hydrated = parsed.map((r) => {
          const fallbackKey =
            r &&
            typeof r.id === 'string' &&
            r.photoKey === 'none' &&
            !r.photoUrl &&
            starterPhotoById[r.id]
              ? starterPhotoById[r.id]
              : r.photoKey;
          return {
            ...r,
            photoKey: fallbackKey,
            category: normalizeCategory(String(r.category || 'Dinner')),
            isStarter: false,
          };
        });

        // One-time non-destructive backfill for newly added homemade starters
        if (!localStorage.getItem(GUEST_STARTER_BACKFILL_KEY)) {
          const existingIds = new Set(hydrated.map((r) => r.id));
          const existingTitles = new Set(
            hydrated.map((r) => String(r.title || '').trim().toLowerCase())
          );
          const newStarters = buildGuestStarterRecipes()
            .filter(
              (s) =>
                !existingIds.has(s.id) &&
                !existingTitles.has(s.title.trim().toLowerCase())
            )
            .map((s) => ({ ...s, isStarter: false }));
          localStorage.setItem(GUEST_STARTER_BACKFILL_KEY, '1');
          if (newStarters.length > 0) {
            const combined = [...newStarters, ...hydrated];
            localStorage.setItem(GUEST_RECIPES_KEY, JSON.stringify(combined));
            return combined;
          }
        }
        return hydrated;
      }
    }
    const starters = buildGuestStarterRecipes().map((r) => ({ ...r, isStarter: false }));
    const legacyRaw = localStorage.getItem(LEGACY_GUEST_RECIPES_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed)) {
        const customRecipes = legacyParsed
          .filter((r) => r && typeof r.id === 'string' && !r.id.startsWith('starter-'))
          .map((r) => ({
            ...r,
            category: normalizeCategory(String(r.category || 'Dinner')),
            isStarter: false,
          }));
        if (customRecipes.length > 0) {
          return [...customRecipes, ...starters];
        }
      }
    }
    return starters;
  } catch {
    // Fall back to starters
  }
  return buildGuestStarterRecipes().map((r) => ({ ...r, isStarter: false }));
}

function loadGuestNotebooks(): RecipeCollection[] {
  try {
    const raw = localStorage.getItem(GUEST_NOTEBOOKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadGuestGroceries(): GroceryItem[] {
  try {
    const raw = localStorage.getItem(GUEST_GROCERIES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 100) : [];
    }
    const legacyRaw = localStorage.getItem(LEGACY_GUEST_GROCERIES_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        return legacyParsed.slice(0, 100);
      }
    }
    return buildGuestStarterGroceries();
  } catch {
    return buildGuestStarterGroceries();
  }
}

function loadGuestReviews(): RecipeReview[] {
  try {
    const raw = localStorage.getItem(GUEST_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 300) : [];
  } catch {
    return [];
  }
}

function getHashRoute(): {
  recipeId: string | null;
  shareId: string | null;
  localSharePayload: string | null;
} {
  try {
    const hash = window.location.hash;
    if (hash.startsWith('#recipe=')) {
      const id = decodeURIComponent(hash.slice('#recipe='.length));
      return { recipeId: id || null, shareId: null, localSharePayload: null };
    }
    if (hash.startsWith('#share=')) {
      const id = decodeURIComponent(hash.slice('#share='.length));
      return { recipeId: null, shareId: id || null, localSharePayload: null };
    }
    if (hash.startsWith('#shared=')) {
      const payload = hash.slice('#shared='.length);
      return { recipeId: null, shareId: null, localSharePayload: payload || null };
    }
  } catch {
    // Ignore malformed hash
  }
  return { recipeId: null, shareId: null, localSharePayload: null };
}

function RecipeBoxApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [cloudRecipes, setCloudRecipes] = useState<Recipe[]>([]);
  const [cloudNotebooks, setCloudNotebooks] = useState<RecipeCollection[]>([]);
  const [cloudGroceries, setCloudGroceries] = useState<GroceryItem[]>([]);
  const [cloudReviews, setCloudReviews] = useState<RecipeReview[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [cloudRecipesLoaded, setCloudRecipesLoaded] = useState(false);

  // Full local CRUD persistence when signed out (survives every refresh!)
  const [guestRecipes, setGuestRecipes] = useState<Recipe[]>(() => loadGuestRecipes());
  const [guestNotebooks, setGuestNotebooks] = useState<RecipeCollection[]>(() => loadGuestNotebooks());
  const [guestGroceries, setGuestGroceries] = useState<GroceryItem[]>(() => loadGuestGroceries());
  const [guestReviews, setGuestReviews] = useState<RecipeReview[]>(() => loadGuestReviews());

  const [activeTab, setActiveTab] = useState<ActiveTab>('recipes');
  const [selectedCategory, setSelectedCategory] = useState<RecipeCategory | 'All'>('All');
  const [selectedDietaryFilters, setSelectedDietaryFilters] = useState<DietaryFilter[]>([]);
  const [selectedNotebookId, setSelectedNotebookId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [ingredientInput, setIngredientInput] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [recentRecipeIds, setRecentRecipeIds] = useState<string[]>([]);
  const [mealPlan, setMealPlan] = useState<MealPlan>({});
  const workspaceDocExistsRef = useRef(false);
  const applyingRemoteWorkspaceRef = useRef(false);
  const recentSyncTimerRef = useRef<number | null>(null);
  const lastSyncedRecentJsonRef = useRef<string>('');
  const latestMealPlanRef = useRef<MealPlan>({});
  const latestRecentIdsRef = useRef<string[]>([]);

  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(() => getHashRoute().recipeId);
  const [incomingShareId, setIncomingShareId] = useState<string | null>(() => getHashRoute().shareId);
  const [incomingLocalSharePayload, setIncomingLocalSharePayload] = useState<string | null>(
    () => getHashRoute().localSharePayload
  );
  const [viewedSharedRecipe, setViewedSharedRecipe] = useState<SharedRecipe | null>(null);
  const [sharedLoading, setSharedLoading] = useState(false);
  const [sharedNotFound, setSharedNotFound] = useState(false);

  const [cloudShares, setCloudShares] = useState<SharedRecipe[]>([]);
  const [shareModalRecipe, setShareModalRecipe] = useState<Recipe | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [seedingStarters, setSeedingStarters] = useState(false);
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('signin');
  const [resendingVerification, setResendingVerification] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [emailVerifiedState, setEmailVerifiedState] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [retryingSync, setRetryingSync] = useState(false);
  const [syncRetryKey, setSyncRetryKey] = useState(0);

  const toastTimerRef = useRef<number | null>(null);
  const prevAuthUidRef = useRef<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (recentSyncTimerRef.current !== null) {
        window.clearTimeout(recentSyncTimerRef.current);
      }
    };
  }, []);

  // Sync URL hash for direct recipe page links & refresh retention
  useEffect(() => {
    if (incomingShareId || incomingLocalSharePayload) return;
    if (selectedRecipeId) {
      const next = `#recipe=${encodeURIComponent(selectedRecipeId)}`;
      if (window.location.hash !== next) {
        window.history.replaceState(null, '', next);
      }
    } else if (window.location.hash.startsWith('#recipe=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [selectedRecipeId, incomingShareId, incomingLocalSharePayload]);

  useEffect(() => {
    const onHashChange = () => {
      const route = getHashRoute();
      setSelectedRecipeId(route.recipeId);
      setIncomingShareId(route.shareId);
      setIncomingLocalSharePayload(route.localSharePayload);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load shared recipe when user visits #share=<id> or #shared=<encoded>
  useEffect(() => {
    if (incomingLocalSharePayload) {
      setSharedLoading(false);
      const decoded = decodeLocalSharePayload(incomingLocalSharePayload);
      if (decoded) {
        setViewedSharedRecipe(decoded);
        setSharedNotFound(false);
      } else {
        setViewedSharedRecipe(null);
        setSharedNotFound(true);
      }
      return;
    }

    if (!incomingShareId) {
      setViewedSharedRecipe(null);
      setSharedLoading(false);
      setSharedNotFound(false);
      return;
    }

    if (!isValidIdString(incomingShareId)) {
      setViewedSharedRecipe(null);
      setSharedLoading(false);
      setSharedNotFound(true);
      return;
    }

    let cancelled = false;
    setSharedLoading(true);
    setSharedNotFound(false);

    const path = `sharedRecipes/${incomingShareId}`;
    getDoc(doc(db, 'sharedRecipes', incomingShareId))
      .then((snap) => {
        if (cancelled) return;
        if (!snap.exists()) {
          setViewedSharedRecipe(null);
          setSharedNotFound(true);
        } else {
          const d = snap.data();
          setViewedSharedRecipe({
            shareId: snap.id,
            ownerId: String(d.ownerId || ''),
            sourceRecipeId: String(d.sourceRecipeId || ''),
            authorName: String(d.authorName || ''),
            title: String(d.title || 'Shared Recipe'),
            subtitle: String(d.subtitle || ''),
            category: normalizeCategory(String(d.category || 'Dinner')),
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
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          });
          setSharedNotFound(false);
        }
        setSharedLoading(false);
      })
      .catch((error) => {
        if (cancelled) return;
        setSharedLoading(false);
        setViewedSharedRecipe(null);
        setSharedNotFound(true);
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch {
          // Logged structurally above
        }
      });

    return () => {
      cancelled = true;
    };
  }, [incomingShareId, incomingLocalSharePayload]);

  // Firestore connection check
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener — strictly clears previous user's state & modals on logout or account switch
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      const nextUid = nextUser?.uid ?? null;
      const prevUid = prevAuthUidRef.current;
      const switchedAccount = prevUid !== null && prevUid !== nextUid;
      prevAuthUidRef.current = nextUid;

      if (!nextUser || switchedAccount) {
        if (recentSyncTimerRef.current !== null) {
          window.clearTimeout(recentSyncTimerRef.current);
          recentSyncTimerRef.current = null;
        }
        setProfile(null);
        setCloudRecipes([]);
        setCloudNotebooks([]);
        setCloudGroceries([]);
        setCloudReviews([]);
        setCloudShares([]);
        setDataLoading(false);
        setCloudRecipesLoaded(false);
        workspaceDocExistsRef.current = false;
        lastSyncedRecentJsonRef.current = '';
        if (switchedAccount) {
          if (prevUid) {
            try {
              localStorage.removeItem(`cupboard_meal_plan_v1_${prevUid}`);
              localStorage.removeItem(`cupboard_recent_recipes_v1_${prevUid}`);
            } catch {
              // Ignore storage access errors
            }
          }
          setMealPlan({});
          setRecentRecipeIds([]);
          latestMealPlanRef.current = {};
          latestRecentIdsRef.current = [];
          setSelectedRecipeId(null);
          setSelectedNotebookId(null);
          setProfileModalOpen(false);
          setEditorOpen(false);
          setEditingRecipe(null);
          setShareModalRecipe(null);
          setActiveTab('recipes');
        }
      }

      setUser(nextUser);
      setEmailVerifiedState(Boolean(nextUser?.emailVerified));
      setCloudSyncError(null);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Save guest data immediately to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(GUEST_RECIPES_KEY, JSON.stringify(guestRecipes));
    } catch {
      // Ignore quota errors
    }
  }, [guestRecipes]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_NOTEBOOKS_KEY, JSON.stringify(guestNotebooks));
    } catch {
      // Ignore quota errors
    }
  }, [guestNotebooks]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_GROCERIES_KEY, JSON.stringify(guestGroceries));
    } catch {
      // Ignore quota errors
    }
  }, [guestGroceries]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_REVIEWS_KEY, JSON.stringify(guestReviews));
    } catch {
      // Ignore quota errors
    }
  }, [guestReviews]);

  const uid = user?.uid ?? null;
  const userDisplayName = user?.displayName ?? '';
  const userEmailVerified = emailVerifiedState;
  const cloudEnabled = Boolean(uid && userEmailVerified);

  const reportCloudError = (
    error: unknown,
    operationType: OperationType,
    path: string | null,
    fallbackMsg: string,
    rethrow = false
  ) => {
    if (isQuotaError(error)) {
      showToast('Daily cloud limit reached. Your recipes will sync again tomorrow.');
      if (rethrow) throw new Error('quota exceeded');
      return;
    }
    const rawMsg = error instanceof Error ? error.message.toLowerCase() : '';
    let friendly = fallbackMsg;
    if (rawMsg.includes('permission')) {
      friendly = 'Cloud permission denied. Please verify your email or sign in again.';
    } else if (rawMsg.includes('offline') || rawMsg.includes('network')) {
      friendly = 'You appear to be offline. Please check your connection and try again.';
    }
    try {
      handleFirestoreError(error, operationType, path);
    } catch (wrapped) {
      showToast(friendly);
      if (rethrow) {
        throw wrapped;
      }
    }
  };

  // Profile load/create on sign-in (only when email is verified per hardened firestore.rules)
  useEffect(() => {
    if (!authReady || !uid || !userEmailVerified) return;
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
        } else {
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
        if (cancelled) return;
        reportCloudError(
          error,
          OperationType.GET,
          path,
          'Could not load your cloud profile right now.'
        );
      }
    };

    loadOrCreateProfile();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, userDisplayName, userEmailVerified]);

  // Real-time Firestore sync when signed in & verified
  useEffect(() => {
    if (!authReady || !uid || !userEmailVerified) {
      setDataLoading(false);
      setCloudRecipesLoaded(false);
      return;
    }
    setDataLoading(true);
    setCloudRecipesLoaded(false);
    setCloudSyncError(null);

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
            category: normalizeCategory(String(d.category || 'Dinner')),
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
        setCloudRecipesLoaded(true);
        setCloudSyncError(null);
      },
      (error) => {
        setDataLoading(false);
        setCloudRecipesLoaded(true);
        if (isQuotaError(error)) {
          setCloudSyncError('Daily cloud read limit reached. Showing local view until tomorrow.');
          showToast('Daily cloud read limit reached.');
          return;
        }
        setCloudSyncError('Could not connect to cloud recipes right now.');
        try {
          handleFirestoreError(error, OperationType.LIST, recipesPath);
        } catch {
          // Logged structurally above
        }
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
            name: String(d.name || 'Untitled Shelf'),
            description: String(d.description || ''),
            tone: (d.tone as CardTone) || 'oat',
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          };
        });
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setCloudNotebooks(list);
      },
      (error) => {
        if (isQuotaError(error)) return;
        try {
          handleFirestoreError(error, OperationType.LIST, notebooksPath);
        } catch {
          // Logged structurally above
        }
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
        try {
          handleFirestoreError(error, OperationType.LIST, groceriesPath);
        } catch {
          // Logged structurally above
        }
      }
    );

    const sharesPath = 'sharedRecipes';
    const sharesQuery = query(
      collection(db, sharesPath),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubShares = onSnapshot(
      sharesQuery,
      (snapshot) => {
        const list: SharedRecipe[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            shareId: docSnap.id,
            ownerId: String(d.ownerId || uid),
            sourceRecipeId: String(d.sourceRecipeId || ''),
            authorName: String(d.authorName || ''),
            title: String(d.title || 'Shared Recipe'),
            subtitle: String(d.subtitle || ''),
            category: normalizeCategory(String(d.category || 'Dinner')),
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
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          };
        });
        setCloudShares(list);
      },
      (error) => {
        if (isQuotaError(error)) return;
        try {
          handleFirestoreError(error, OperationType.LIST, sharesPath);
        } catch {
          // Logged structurally above
        }
      }
    );

    const workspacePath = `users/${uid}/meta/workspace`;
    const workspaceRef = doc(db, 'users', uid, 'meta', 'workspace');
    const unsubWorkspace = onSnapshot(
      workspaceRef,
      (snap) => {
        workspaceDocExistsRef.current = snap.exists();
        if (!snap.exists()) return;
        const d = snap.data();
        const rawPlan = d.mealPlan;
        const remotePlan: MealPlan = {};
        if (rawPlan && typeof rawPlan === 'object' && !Array.isArray(rawPlan)) {
          Object.entries(rawPlan).slice(0, 21).forEach(([k, v]) => {
            if (typeof k === 'string' && typeof v === 'string' && v.length > 0) {
              remotePlan[k] = v;
            }
          });
        }
        const remoteRecent: string[] = Array.isArray(d.recentRecipeIds)
          ? d.recentRecipeIds
              .filter((id): id is string => typeof id === 'string' && isValidIdString(id))
              .slice(0, 6)
          : [];

        applyingRemoteWorkspaceRef.current = true;
        lastSyncedRecentJsonRef.current = JSON.stringify(remoteRecent);
        latestMealPlanRef.current = remotePlan;
        latestRecentIdsRef.current = remoteRecent;
        setMealPlan(remotePlan);
        setRecentRecipeIds(remoteRecent);
        try {
          localStorage.setItem(`cupboard_meal_plan_v1_${uid}`, JSON.stringify(remotePlan));
          localStorage.setItem(`cupboard_recent_recipes_v1_${uid}`, JSON.stringify(remoteRecent));
        } catch {
          // Ignore storage quota errors
        }
        Promise.resolve().then(() => {
          applyingRemoteWorkspaceRef.current = false;
        });
      },
      (error) => {
        if (isQuotaError(error)) return;
        try {
          handleFirestoreError(error, OperationType.GET, workspacePath);
        } catch {
          // Non-blocking: local cache remains available
        }
      }
    );

    const reviewsPath = `users/${uid}/reviews`;
    const reviewsQuery = query(
      collection(db, reviewsPath),
      where('ownerId', '==', uid),
      limit(300)
    );
    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        const list: RecipeReview[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId || uid),
            recipeId: String(d.recipeId || ''),
            rating: Number(d.rating || 0),
            comment: String(d.comment || ''),
            authorName: String(d.authorName || 'Home Cook'),
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          };
        });
        setCloudReviews(list);
      },
      (error) => {
        if (isQuotaError(error)) return;
        try {
          handleFirestoreError(error, OperationType.LIST, reviewsPath);
        } catch {
          // Non-blocking: reviews remain empty if unavailable
        }
      }
    );

    return () => {
      unsubRecipes();
      unsubNotebooks();
      unsubGroceries();
      unsubShares();
      unsubWorkspace();
      unsubReviews();
    };
  }, [authReady, uid, userEmailVerified, syncRetryKey]);

  const activeRecipes = cloudEnabled ? cloudRecipes : guestRecipes;
  const activeNotebooks = cloudEnabled ? cloudNotebooks : guestNotebooks;
  const activeGroceries = cloudEnabled ? cloudGroceries : guestGroceries;
  const activeReviews = cloudEnabled ? cloudReviews : guestReviews;
  const groceryUncheckedCount = activeGroceries.filter((g) => !g.checked).length;
  const duplicateGroceryCount = useMemo(
    () => countCombinableDuplicates(activeGroceries.filter((g) => !g.checked)),
    [activeGroceries]
  );
  const totalFavorites = activeRecipes.filter((r) => r.isFavorite).length;
  const totalCookedCount = activeRecipes.reduce((sum, r) => sum + (r.timesCooked || 0), 0);

  const reviewsByRecipeId = useMemo(() => {
    const map: Record<string, RecipeReview[]> = {};
    for (const review of activeReviews) {
      if (!review.recipeId) continue;
      if (!map[review.recipeId]) map[review.recipeId] = [];
      map[review.recipeId].push(review);
    }
    return map;
  }, [activeReviews]);

  const reviewSummaryByRecipeId = useMemo(() => {
    const map: Record<string, ReviewSummary> = {};
    for (const [recipeId, list] of Object.entries(reviewsByRecipeId)) {
      if (list.length === 0) continue;
      const sum = list.reduce((acc, r) => acc + r.rating, 0);
      map[recipeId] = {
        average: Math.round((sum / list.length) * 10) / 10,
        count: list.length,
      };
    }
    return map;
  }, [reviewsByRecipeId]);

  const sharedBySourceId = useMemo(() => {
    const map: Record<string, SharedRecipe> = {};
    cloudShares.forEach((s) => {
      if (s.sourceRecipeId) {
        map[s.sourceRecipeId] = s;
      }
    });
    return map;
  }, [cloudShares]);

  const notebookNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    activeNotebooks.forEach((n) => {
      map[n.id] = n.name;
    });
    return map;
  }, [activeNotebooks]);

  const activeSearchTerms = useMemo(
    () => parsePantryTerms(searchQuery),
    [searchQuery]
  );

  const { visibleRecipes, ingredientMatchMap, ingredientAnalysisMap } = useMemo(() => {
    const matchMap: Record<string, string[]> = {};
    const analysisMap: Record<string, RecipeIngredientAnalysis> = {};
    const list = activeRecipes.filter((r) => {
      if (activeTab === 'favorites' && !r.isFavorite) return false;
      if (selectedNotebookId && r.collectionId !== selectedNotebookId) return false;
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
      if (
        selectedDietaryFilters.length > 0 &&
        !matchesAllDietaryFilters(r, selectedDietaryFilters)
      ) {
        return false;
      }
      if (activeSearchTerms.length === 0) return true;
      const analysis = analyzeRecipeIngredients(r, activeSearchTerms);
      if (analysis.score > 0) {
        matchMap[r.id] = analysis.matchedTerms;
        analysisMap[r.id] = analysis;
        return true;
      }
      return false;
    });

    const compareBySort = (a: Recipe, b: Recipe) => {
      if (sortBy === 'quickest') {
        return a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes);
      }
      if (sortBy === 'oldest') {
        return (a.createdAt || a.updatedAt || 0) - (b.createdAt || b.updatedAt || 0);
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'most-cooked') {
        return (b.timesCooked || 0) - (a.timesCooked || 0);
      }
      if (sortBy === 'highest-rated') {
        const ra = reviewSummaryByRecipeId[a.id]?.average ?? 0;
        const rb = reviewSummaryByRecipeId[b.id]?.average ?? 0;
        if (rb !== ra) return rb - ra;
        return (reviewSummaryByRecipeId[b.id]?.count ?? 0) - (reviewSummaryByRecipeId[a.id]?.count ?? 0);
      }
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    };

    const sorted = [...list].sort((a, b) => {
      if (activeSearchTerms.length > 0) {
        const termDiff = (matchMap[b.id]?.length || 0) - (matchMap[a.id]?.length || 0);
        if (termDiff !== 0) return termDiff;
        const pctDiff =
          (analysisMap[b.id]?.matchPercent || 0) - (analysisMap[a.id]?.matchPercent || 0);
        if (pctDiff !== 0) return pctDiff;
      }
      return compareBySort(a, b);
    });

    return {
      visibleRecipes: sorted,
      ingredientMatchMap: matchMap,
      ingredientAnalysisMap: analysisMap,
    };
  }, [
    activeRecipes,
    activeTab,
    selectedNotebookId,
    selectedCategory,
    selectedDietaryFilters,
    activeSearchTerms,
    sortBy,
    reviewSummaryByRecipeId,
  ]);

  const everydaySuggestions = useMemo(() => {
    const desired: { id: string; label: string; titleHint: string }[] = [
      { id: 'starter-aloo-sabzi', label: 'Aloo ki Sabzi', titleHint: 'aloo sabzi' },
      { id: 'starter-aloo-curry', label: 'Aloo Curry', titleHint: 'aloo curry' },
      { id: 'starter-vegetable-fried-rice', label: 'Vegetable Fried Rice', titleHint: 'vegetable fried rice' },
      { id: 'starter-chicken-chowmein', label: 'Chicken Chowmein', titleHint: 'chicken chowmein' },
      { id: 'starter-vegetable-pasta', label: 'Vegetable Pasta', titleHint: 'vegetable pasta' },
      { id: 'starter-daal-chawal', label: 'Daal Chawal', titleHint: 'daal chawal' },
      { id: 'starter-chicken-karahi', label: 'Chicken Karahi', titleHint: 'chicken karahi' },
      { id: 'starter-vegetable-sandwiches', label: 'Vegetable Sandwiches', titleHint: 'vegetable sandwich' },
    ];
    const picked: { recipe: Recipe; eyebrow: string }[] = [];
    const seen = new Set<string>();
    for (const item of desired) {
      const match = activeRecipes.find(
        (r) =>
          !seen.has(r.id) &&
          (r.id === item.id || r.title.toLowerCase().includes(item.titleHint))
      );
      if (match) {
        seen.add(match.id);
        picked.push({ recipe: match, eyebrow: item.label });
      }
    }
    return picked;
  }, [activeRecipes]);

  const showEverydaySection =
    activeTab === 'recipes' &&
    !selectedNotebookId &&
    !searchQuery &&
    selectedCategory === 'All' &&
    selectedDietaryFilters.length === 0 &&
    everydaySuggestions.length > 0;

  const shelfRecipes = useMemo(() => {
    if (!showEverydaySection) return visibleRecipes;
    const everydayIds = new Set(everydaySuggestions.map((item) => item.recipe.id));
    return visibleRecipes.filter((r) => !everydayIds.has(r.id));
  }, [showEverydaySection, everydaySuggestions, visibleRecipes]);

  const recentlyAddedRecipes = useMemo(
    () => [...activeRecipes].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)).slice(0, 3),
    [activeRecipes]
  );

  const mealPlanSummary = useMemo(() => {
    const byId = new Map(activeRecipes.map((r) => [r.id, r]));
    let count = 0;
    let nextLabel: string | null = null;
    for (const day of WEEK_DAYS) {
      for (const slot of MEAL_SLOTS) {
        const rid = mealPlan[`${day}:${slot.id}`];
        const found = rid ? byId.get(rid) : undefined;
        if (found) {
          count += 1;
          if (!nextLabel) {
            nextLabel = `${day.slice(0, 3)} ${slot.label}: ${found.title}`;
          }
        }
      }
    }
    return { count, nextLabel };
  }, [activeRecipes, mealPlan]);

  // Scoped local persistence for Recently Viewed recipes & Weekly Meal Plan
  const storageScope = user?.uid || 'guest';
  const recentStorageKey = `cupboard_recent_recipes_v1_${storageScope}`;
  const mealPlanStorageKey = `cupboard_meal_plan_v1_${storageScope}`;

  useEffect(() => {
    latestMealPlanRef.current = mealPlan;
  }, [mealPlan]);

  useEffect(() => {
    latestRecentIdsRef.current = recentRecipeIds;
  }, [recentRecipeIds]);

  const writeWorkspaceCloud = async (nextMealPlan: MealPlan, nextRecentIds: string[]) => {
    if (!cloudEnabled || !uid) return;
    const cleanPlan: MealPlan = {};
    Object.entries(nextMealPlan).slice(0, 21).forEach(([k, v]) => {
      if (typeof k === 'string' && typeof v === 'string' && v.length > 0) {
        cleanPlan[k] = v;
      }
    });
    const cleanRecent = nextRecentIds.filter((id) => isValidIdString(id)).slice(0, 6);
    const workspaceRef = doc(db, 'users', uid, 'meta', 'workspace');
    const path = `users/${uid}/meta/workspace`;
    try {
      if (workspaceDocExistsRef.current) {
        await updateDoc(workspaceRef, {
          mealPlan: cleanPlan,
          recentRecipeIds: cleanRecent,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(workspaceRef, {
          ownerId: uid,
          mealPlan: cleanPlan,
          recentRecipeIds: cleanRecent,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        workspaceDocExistsRef.current = true;
      }
      lastSyncedRecentJsonRef.current = JSON.stringify(cleanRecent);
    } catch (error) {
      if (isQuotaError(error)) return;
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch {
        // Non-blocking: local copy stays intact
      }
    }
  };

  useEffect(() => {
    try {
      const rawRecent = localStorage.getItem(recentStorageKey);
      const parsedRecent = rawRecent ? JSON.parse(rawRecent) : [];
      const nextRecent = Array.isArray(parsedRecent)
        ? parsedRecent.filter((id): id is string => typeof id === 'string').slice(0, 6)
        : [];
      setRecentRecipeIds(nextRecent);
      latestRecentIdsRef.current = nextRecent;
    } catch {
      setRecentRecipeIds([]);
      latestRecentIdsRef.current = [];
    }

    try {
      const rawPlan = localStorage.getItem(mealPlanStorageKey);
      const parsedPlan = rawPlan ? JSON.parse(rawPlan) : {};
      const nextPlan =
        parsedPlan && typeof parsedPlan === 'object' && !Array.isArray(parsedPlan)
          ? parsedPlan
          : {};
      setMealPlan(nextPlan);
      latestMealPlanRef.current = nextPlan;
    } catch {
      setMealPlan({});
      latestMealPlanRef.current = {};
    }
  }, [recentStorageKey, mealPlanStorageKey]);

  useEffect(() => {
    if (!selectedRecipeId) return;
    const prev = latestRecentIdsRef.current;
    if (prev[0] === selectedRecipeId) return;
    const next = [selectedRecipeId, ...prev.filter((id) => id !== selectedRecipeId)].slice(0, 6);
    latestRecentIdsRef.current = next;
    setRecentRecipeIds(next);
    try {
      localStorage.setItem(recentStorageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    if (cloudEnabled && uid && !applyingRemoteWorkspaceRef.current) {
      const nextJson = JSON.stringify(next);
      if (nextJson !== lastSyncedRecentJsonRef.current) {
        if (recentSyncTimerRef.current !== null) {
          window.clearTimeout(recentSyncTimerRef.current);
        }
        recentSyncTimerRef.current = window.setTimeout(() => {
          recentSyncTimerRef.current = null;
          void writeWorkspaceCloud(latestMealPlanRef.current, next);
        }, 1500);
      }
    }
  }, [selectedRecipeId, recentStorageKey, cloudEnabled, uid]);

  const recentRecipes = useMemo(() => {
    const byId = new Map(activeRecipes.map((r) => [r.id, r]));
    return recentRecipeIds
      .map((id) => byId.get(id))
      .filter((r): r is Recipe => Boolean(r))
      .slice(0, 5);
  }, [recentRecipeIds, activeRecipes]);

  const persistMealPlan = (updater: (prev: MealPlan) => MealPlan) => {
    const next = updater(latestMealPlanRef.current);
    latestMealPlanRef.current = next;
    setMealPlan(next);
    try {
      localStorage.setItem(mealPlanStorageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    if (cloudEnabled && uid) {
      void writeWorkspaceCloud(next, latestRecentIdsRef.current);
    }
  };

  const handleAssignMealSlot = (day: WeekDay, slot: MealSlot, recipeId: string) => {
    const existed = Boolean(mealPlan[`${day}:${slot}`]);
    persistMealPlan((prev) => ({ ...prev, [`${day}:${slot}`]: recipeId }));
    showToast(existed ? `Updated ${day} ${slot}.` : `Added to ${day} ${slot}.`);
  };

  const handleRemoveMealSlot = (day: WeekDay, slot: MealSlot) => {
    persistMealPlan((prev) => {
      const next = { ...prev };
      delete next[`${day}:${slot}`];
      return next;
    });
  };

  const handleClearMealWeek = () => {
    persistMealPlan(() => ({}));
  };

  const handleClearRecent = () => {
    if (recentSyncTimerRef.current !== null) {
      window.clearTimeout(recentSyncTimerRef.current);
      recentSyncTimerRef.current = null;
    }
    setRecentRecipeIds([]);
    latestRecentIdsRef.current = [];
    try {
      localStorage.removeItem(recentStorageKey);
    } catch {
      // Ignore
    }
    if (cloudEnabled && uid) {
      void writeWorkspaceCloud(latestMealPlanRef.current, []);
    }
  };

  const selectedRecipe = useMemo(
    () => activeRecipes.find((r) => r.id === selectedRecipeId) ?? null,
    [activeRecipes, selectedRecipeId]
  );

  // Clear stale recipe hash once the active recipe list has loaded
  useEffect(() => {
    if (!authReady || dataLoading || !selectedRecipeId) return;
    if (cloudEnabled && !cloudRecipesLoaded) return;
    if (!selectedRecipe) {
      setSelectedRecipeId(null);
    }
  }, [authReady, dataLoading, cloudEnabled, cloudRecipesLoaded, selectedRecipeId, selectedRecipe]);

  // ---------- Auth ----------
  const openSignInModal = (mode: AuthMode = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser || resendingVerification) return;
    setResendingVerification(true);
    try {
      await sendEmailVerification(auth.currentUser);
      showToast('Verification email sent. Check your inbox and spam folder.');
    } catch (error) {
      const mapped = getFriendlyAuthError(error);
      showToast(mapped.message || 'Could not send verification email right now.');
    } finally {
      setResendingVerification(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!auth.currentUser || checkingVerification) return;
    setCheckingVerification(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      const verified = Boolean(refreshed?.emailVerified);
      setEmailVerifiedState(verified);
      setUser(refreshed);
      if (verified) {
        showToast('Email verified — cloud sync is now active!');
      } else {
        showToast('Not verified yet. Click the link in your inbox, then try again.');
      }
    } catch {
      showToast('Could not check verification status right now.');
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleSignOut = async () => {
    const signingOutUid = auth.currentUser?.uid ?? uid;
    try {
      if (recentSyncTimerRef.current !== null) {
        window.clearTimeout(recentSyncTimerRef.current);
        recentSyncTimerRef.current = null;
      }
      await signOut(auth);
      if (signingOutUid) {
        try {
          localStorage.removeItem(`cupboard_meal_plan_v1_${signingOutUid}`);
          localStorage.removeItem(`cupboard_recent_recipes_v1_${signingOutUid}`);
        } catch {
          // Ignore storage access errors
        }
      }
      setProfileModalOpen(false);
      setEditorOpen(false);
      setEditingRecipe(null);
      setShareModalRecipe(null);
      setSelectedRecipeId(null);
      setSelectedNotebookId(null);
      setSearchQuery('');
      setIngredientInput('');
      setSelectedCategory('All');
      setSelectedDietaryFilters([]);
      setActiveTab('recipes');
      showToast('Signed out. Showing your local recipe box.');
    } catch {
      showToast('Could not sign out right now. Please try again.');
    }
  };

  // ---------- Seeding & Sync Local ----------
  const handleSeedStarters = async () => {
    if (!uid || !cloudEnabled || seedingStarters) return;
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
      showToast(`Added ${STARTER_RECIPES.length} homemade recipes to your cloud box.`);
    } catch (error) {
      reportCloudError(
        error,
        OperationType.WRITE,
        `users/${uid}/recipes`,
        'Could not add starter recipes right now.'
      );
    } finally {
      setSeedingStarters(false);
    }
  };

  const missingCloudStarters = useMemo(() => {
    if (!cloudEnabled || cloudRecipes.length === 0) return [];
    const existingIds = new Set(cloudRecipes.map((r) => r.id));
    const existingTitles = new Set(cloudRecipes.map((r) => r.title.trim().toLowerCase()));
    const latestStarters = new Set([
      'starter-vegetable-chowmein',
      'starter-palak-paneer',
      'starter-masala-khichdi',
      'starter-aloo-curry',
      'starter-vegetable-sandwiches',
      'starter-vegetable-pulao',
    ]);
    return STARTER_RECIPES.filter(
      (s) =>
        latestStarters.has(s.id) &&
        !existingIds.has(s.id) &&
        !existingTitles.has(s.title.trim().toLowerCase())
    );
  }, [cloudEnabled, cloudRecipes]);

  const handleAddMissingStarters = async () => {
    if (!uid || !cloudEnabled || seedingStarters || missingCloudStarters.length === 0) return;
    setSeedingStarters(true);
    const batch = writeBatch(db);
    try {
      for (const starter of missingCloudStarters) {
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
      await batch.commit();
      showToast(
        `Added ${missingCloudStarters.length} new homemade ${
          missingCloudStarters.length === 1 ? 'recipe' : 'recipes'
        } to your cloud box.`
      );
    } catch (error) {
      reportCloudError(
        error,
        OperationType.WRITE,
        `users/${uid}/recipes`,
        'Could not add the new recipes right now.'
      );
    } finally {
      setSeedingStarters(false);
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!uid || !cloudEnabled || syncingLocal) return;
    const customLocalRecipes = guestRecipes.filter((r) => !r.id.startsWith('starter-'));
    const localNotebooks = guestNotebooks.slice(0, 15);
    const localGroceries = guestGroceries
      .filter((g) => !g.id.startsWith('starter-gro-'))
      .slice(0, 40);
    if (customLocalRecipes.length === 0 && localNotebooks.length === 0 && localGroceries.length === 0) {
      return;
    }

    setSyncingLocal(true);
    const batch = writeBatch(db);
    const notebookIdMap = new Map<string, string>();
    try {
      localNotebooks.forEach((nb) => {
        const id = isValidIdString(nb.id) ? nb.id : makeDocId('nb');
        notebookIdMap.set(nb.id, id);
        batch.set(doc(db, 'users', uid, 'collections', id), {
          ownerId: uid,
          name: nb.name.slice(0, BLUEPRINT_LIMITS.collectionNameMax),
          description: nb.description.slice(0, BLUEPRINT_LIMITS.collectionDescMax),
          tone: nb.tone,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const recipesToMove = customLocalRecipes.slice(0, 20);
      const queuedRecipeIds = new Set<string>();
      recipesToMove.forEach((rec) => {
        const id = isValidIdString(rec.id) ? rec.id : makeDocId('rec');
        const mappedCollectionId =
          rec.collectionId && notebookIdMap.has(rec.collectionId)
            ? notebookIdMap.get(rec.collectionId) || ''
            : '';
        const cleanIngredients = rec.ingredients
          .filter((ing) => ing && typeof ing.name === 'string' && ing.name.trim().length > 0)
          .slice(0, BLUEPRINT_LIMITS.ingredientsMax)
          .map((ing) => ({
            amount: String(ing.amount ?? '').slice(0, 24),
            unit: String(ing.unit ?? '').slice(0, 24),
            name: String(ing.name).trim().slice(0, 120),
          }));
        const cleanSteps = rec.steps
          .filter((st) => typeof st === 'string' && st.trim().length > 0)
          .slice(0, BLUEPRINT_LIMITS.stepsMax)
          .map((st) => st.trim().slice(0, 600));
        if (cleanIngredients.length === 0 || cleanSteps.length === 0) return;

        queuedRecipeIds.add(rec.id);
        batch.set(doc(db, 'users', uid, 'recipes', id), {
          ownerId: uid,
          title: rec.title.slice(0, BLUEPRINT_LIMITS.titleMax),
          subtitle: rec.subtitle.slice(0, BLUEPRINT_LIMITS.subtitleMax),
          category: rec.category,
          prepMinutes: rec.prepMinutes,
          cookMinutes: rec.cookMinutes,
          servings: rec.servings,
          difficulty: rec.difficulty,
          photoKey: rec.photoKey,
          photoUrl: isSafePhotoUrl(rec.photoUrl)
            ? rec.photoUrl.trim().slice(0, BLUEPRINT_LIMITS.photoUrlMax)
            : '',
          cardTone: rec.cardTone,
          ingredients: cleanIngredients,
          steps: cleanSteps,
          notes: rec.notes.slice(0, BLUEPRINT_LIMITS.notesMax),
          source: rec.source.slice(0, BLUEPRINT_LIMITS.sourceMax),
          collectionId: mappedCollectionId,
          isFavorite: rec.isFavorite,
          timesCooked: rec.timesCooked || 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      localGroceries.forEach((item) => {
        const id = isValidIdString(item.id) ? item.id : makeDocId('gro');
        batch.set(doc(db, 'users', uid, 'groceries', id), {
          ownerId: uid,
          label: item.label.slice(0, BLUEPRINT_LIMITS.groceryLabelMax),
          recipeTitle: item.recipeTitle.slice(0, 100),
          checked: Boolean(item.checked),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      if (queuedRecipeIds.size > 0) {
        setGuestRecipes((prev) => prev.filter((r) => !queuedRecipeIds.has(r.id)));
      }
      if (localNotebooks.length > 0) {
        const movedNotebookIds = new Set(localNotebooks.map((n) => n.id));
        setGuestNotebooks((prev) => prev.filter((n) => !movedNotebookIds.has(n.id)));
      }
      if (localGroceries.length > 0) {
        const movedGroceryIds = new Set(localGroceries.map((g) => g.id));
        setGuestGroceries((prev) => prev.filter((g) => !movedGroceryIds.has(g.id)));
      }
      const totalMoved = queuedRecipeIds.size + localNotebooks.length + localGroceries.length;
      showToast(`Moved ${totalMoved} local ${totalMoved === 1 ? 'item' : 'items'} to your cloud box.`);
    } catch (error) {
      reportCloudError(
        error,
        OperationType.WRITE,
        `users/${uid}/recipes`,
        'Could not move local items to cloud right now.'
      );
    } finally {
      setSyncingLocal(false);
    }
  };

  // ---------- Full Recipe CRUD (Cloud OR Local Persistence) ----------
  const handleOpenAddRecipe = () => {
    setEditingRecipe(null);
    setEditorOpen(true);
  };

  const handleSaveRecipe = async (draft: RecipeDraft, existingId?: string) => {
    const now = Date.now();
    const isUpdate = Boolean(existingId);

    if (!cloudEnabled || !uid) {
      if (isUpdate && existingId) {
        setGuestRecipes((prev) =>
          prev.map((r) =>
            r.id === existingId ? { ...r, ...draft, updatedAt: now } : r
          )
        );
        showToast(uid ? 'Changes saved locally (verify email to sync).' : 'Changes saved.');
      } else {
        const created: Recipe = {
          id: makeDocId('rec'),
          ownerId: 'local',
          ...draft,
          timesCooked: 0,
          createdAt: now,
          updatedAt: now,
        };
        setGuestRecipes((prev) => [created, ...prev]);
        showToast(uid ? 'Saved locally — verify email to sync.' : 'Recipe saved to your box.');
      }
      return;
    }

    const validUpdate = Boolean(existingId && isValidIdString(existingId));
    const recipeId = validUpdate ? existingId! : makeDocId('rec');
    const path = `users/${uid}/recipes/${recipeId}`;
    const ref = doc(db, 'users', uid, 'recipes', recipeId);

    try {
      if (validUpdate) {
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
        showToast('Saved to your cloud recipe box.');
      }
    } catch (error) {
      reportCloudError(
        error,
        validUpdate ? OperationType.UPDATE : OperationType.CREATE,
        path,
        'Could not save this recipe right now.',
        true
      );
    }
  };

  const pruneDeletedRecipeFromWorkspace = (deletedId: string) => {
    const hasInPlan = Object.values(latestMealPlanRef.current).includes(deletedId);
    const hasInRecent = latestRecentIdsRef.current.includes(deletedId);
    if (!hasInPlan && !hasInRecent) return;

    const nextPlan: MealPlan = hasInPlan
      ? Object.fromEntries(
          Object.entries(latestMealPlanRef.current).filter(([, rid]) => rid !== deletedId)
        )
      : latestMealPlanRef.current;
    const nextRecent = hasInRecent
      ? latestRecentIdsRef.current.filter((id) => id !== deletedId)
      : latestRecentIdsRef.current;

    if (hasInPlan) {
      latestMealPlanRef.current = nextPlan;
      setMealPlan(nextPlan);
      try {
        localStorage.setItem(mealPlanStorageKey, JSON.stringify(nextPlan));
      } catch {
        // Ignore storage quota errors
      }
    }
    if (hasInRecent) {
      if (recentSyncTimerRef.current !== null) {
        window.clearTimeout(recentSyncTimerRef.current);
        recentSyncTimerRef.current = null;
      }
      latestRecentIdsRef.current = nextRecent;
      setRecentRecipeIds(nextRecent);
      try {
        localStorage.setItem(recentStorageKey, JSON.stringify(nextRecent));
      } catch {
        // Ignore storage quota errors
      }
    }
    if (cloudEnabled && uid) {
      void writeWorkspaceCloud(nextPlan, nextRecent);
    }
  };

  const handleDeleteRecipe = async (recipe: Recipe) => {
    if (!cloudEnabled || !uid) {
      if (recipe.photoKey.startsWith('upload_')) {
        await deleteUploadedPhoto(recipe.photoKey);
      }
      setGuestRecipes((prev) => prev.filter((r) => r.id !== recipe.id));
      setGuestReviews((prev) => prev.filter((rev) => rev.recipeId !== recipe.id));
      pruneDeletedRecipeFromWorkspace(recipe.id);
      if (selectedRecipeId === recipe.id) setSelectedRecipeId(null);
      showToast('Recipe removed.');
      return;
    }
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      const existingShare = sharedBySourceId[recipe.id];
      const recipeReviews = cloudReviews.filter((rev) => rev.recipeId === recipe.id);
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'recipes', recipe.id));
      if (existingShare) {
        batch.delete(doc(db, 'sharedRecipes', existingShare.shareId));
      }
      recipeReviews.forEach((rev) => {
        batch.delete(doc(db, 'users', uid, 'reviews', rev.id));
      });
      await batch.commit();
      if (recipe.photoKey.startsWith('upload_')) {
        await deleteUploadedPhoto(recipe.photoKey);
      }
      if (recipe.photoUrl) {
        await deleteCloudRecipeImage(recipe.photoUrl, uid);
      }
      pruneDeletedRecipeFromWorkspace(recipe.id);
      if (selectedRecipeId === recipe.id) setSelectedRecipeId(null);
      showToast('Recipe removed.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.DELETE,
        path,
        'Could not remove that recipe right now.',
        true
      );
    }
  };

  // ---------- Profile & Recipe Sharing ----------
  const handleSaveProfile = async (next: { displayName: string; unitSystem: UnitSystem }) => {
    if (!uid || !cloudEnabled) return;
    const cleanName = next.displayName.trim().slice(0, 80) || 'Home Cook';
    const path = `users/${uid}/profile/info`;
    try {
      if (profile) {
        await updateDoc(doc(db, 'users', uid, 'profile', 'info'), {
          displayName: cleanName,
          unitSystem: next.unitSystem,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', uid, 'profile', 'info'), {
          uid,
          displayName: cleanName,
          unitSystem: next.unitSystem,
          seededStarters: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: cleanName }).catch(() => {
          // Display name is already persisted in Firestore profile
        });
      }
      setProfile((prev) => ({
        uid,
        displayName: cleanName,
        unitSystem: next.unitSystem,
        seededStarters: prev?.seededStarters ?? false,
      }));
      showToast('Profile saved.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not update your profile right now.',
        true
      );
    }
  };

  const handleCreateOrUpdateShare = async (recipe: Recipe): Promise<string> => {
    if (!uid || !cloudEnabled) {
      throw new Error('Sign in and verify your email to create a cloud share link.');
    }
    const existing = sharedBySourceId[recipe.id];
    const shareId = existing?.shareId || generateShareId();
    const path = `sharedRecipes/${shareId}`;
    const authorName = (profile?.displayName || user?.displayName || 'Home Cook')
      .trim()
      .slice(0, 80);

    const payload = {
      authorName,
      title: recipe.title.slice(0, BLUEPRINT_LIMITS.titleMax),
      subtitle: recipe.subtitle.slice(0, BLUEPRINT_LIMITS.subtitleMax),
      category: recipe.category,
      prepMinutes: recipe.prepMinutes,
      cookMinutes: recipe.cookMinutes,
      servings: recipe.servings,
      difficulty: recipe.difficulty,
      photoKey: sanitizePhotoKeyForSharing(recipe.photoKey),
      photoUrl: isSafePhotoUrl(recipe.photoUrl)
        ? recipe.photoUrl.trim().slice(0, BLUEPRINT_LIMITS.photoUrlMax)
        : '',
      cardTone: recipe.cardTone,
      ingredients: recipe.ingredients.slice(0, BLUEPRINT_LIMITS.ingredientsMax),
      steps: recipe.steps.slice(0, BLUEPRINT_LIMITS.stepsMax),
      notes: recipe.notes.slice(0, BLUEPRINT_LIMITS.notesMax),
      source: recipe.source.slice(0, BLUEPRINT_LIMITS.sourceMax),
      updatedAt: serverTimestamp(),
    };

    try {
      if (existing) {
        await updateDoc(doc(db, 'sharedRecipes', shareId), payload);
        showToast('Shared recipe updated and link copied.');
      } else {
        await setDoc(doc(db, 'sharedRecipes', shareId), {
          ownerId: uid,
          sourceRecipeId: recipe.id,
          ...payload,
          createdAt: serverTimestamp(),
        });
        showToast('Shareable link created and copied.');
      }
      return shareId;
    } catch (error) {
      reportCloudError(
        error,
        existing ? OperationType.UPDATE : OperationType.CREATE,
        path,
        'Could not share this recipe right now.',
        true
      );
      return shareId;
    }
  };

  const handleRevokeShare = async (shareId: string) => {
    if (!uid || !cloudEnabled || !isValidIdString(shareId)) return;
    const path = `sharedRecipes/${shareId}`;
    try {
      await deleteDoc(doc(db, 'sharedRecipes', shareId));
      showToast('Sharing stopped. The old link no longer works.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.DELETE,
        path,
        'Could not remove the shared link right now.',
        true
      );
    }
  };

  const handleExitSharedView = () => {
    setIncomingShareId(null);
    setIncomingLocalSharePayload(null);
    setViewedSharedRecipe(null);
    setSharedNotFound(false);
    setSelectedRecipeId(null);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  };

  const handleSaveSharedCopy = async (shared: SharedRecipe) => {
    await handleSaveRecipe({
      title: shared.title,
      subtitle: shared.subtitle,
      category: shared.category,
      prepMinutes: shared.prepMinutes,
      cookMinutes: shared.cookMinutes,
      servings: shared.servings,
      difficulty: shared.difficulty,
      photoKey: sanitizePhotoKeyForSharing(shared.photoKey),
      photoUrl: shared.photoUrl,
      cardTone: shared.cardTone,
      ingredients: shared.ingredients,
      steps: shared.steps,
      notes: shared.notes,
      source: shared.source || (shared.authorName ? `Shared by ${shared.authorName}` : 'Shared recipe'),
      collectionId: '',
      isFavorite: false,
    });
  };

  const handleToggleFavorite = async (recipe: Recipe) => {
    const nextFav = !recipe.isFavorite;
    if (!cloudEnabled || !uid) {
      setGuestRecipes((prev) =>
        prev.map((r) =>
          r.id === recipe.id ? { ...r, isFavorite: nextFav, updatedAt: Date.now() } : r
        )
      );
      showToast(nextFav ? 'Saved to favourites.' : 'Removed from favourites.');
      return;
    }
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'recipes', recipe.id), {
        isFavorite: nextFav,
        updatedAt: serverTimestamp(),
      });
      showToast(nextFav ? 'Saved to favourites.' : 'Removed from favourites.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not update favourite status right now.'
      );
    }
  };

  const handleMarkCooked = async (recipe: Recipe) => {
    if (!cloudEnabled || !uid) {
      setGuestRecipes((prev) =>
        prev.map((r) =>
          r.id === recipe.id
            ? { ...r, timesCooked: (r.timesCooked || 0) + 1, updatedAt: Date.now() }
            : r
        )
      );
      showToast('Lovely — added another tally to this recipe.');
      return;
    }
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'recipes', recipe.id), {
        timesCooked: increment(1),
        updatedAt: serverTimestamp(),
      });
      showToast('Lovely — added another tally to this recipe.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not update cook count right now.'
      );
    }
  };

  const handleAssignNotebook = async (recipe: Recipe, collectionId: string) => {
    if (!cloudEnabled || !uid) {
      setGuestRecipes((prev) =>
        prev.map((r) =>
          r.id === recipe.id ? { ...r, collectionId, updatedAt: Date.now() } : r
        )
      );
      showToast(collectionId ? 'Moved to shelf.' : 'Removed from shelf.');
      return;
    }
    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'recipes', recipe.id), {
        collectionId,
        updatedAt: serverTimestamp(),
      });
      showToast(collectionId ? 'Moved to shelf.' : 'Removed from shelf.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not move that recipe right now.'
      );
    }
  };

  const handleUpdateRecipeNotes = async (recipe: Recipe, notes: string) => {
    const cleanNotes = notes.trim().slice(0, BLUEPRINT_LIMITS.notesMax);
    if (!cloudEnabled || !uid) {
      setGuestRecipes((prev) =>
        prev.map((r) =>
          r.id === recipe.id ? { ...r, notes: cleanNotes, updatedAt: Date.now() } : r
        )
      );
      showToast('Kitchen notes saved.');
      return;
    }

    const path = `users/${uid}/recipes/${recipe.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'recipes', recipe.id), {
        notes: cleanNotes,
        updatedAt: serverTimestamp(),
      });
      showToast('Kitchen notes saved.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not save kitchen notes right now.',
        true
      );
    }
  };

  // ---------- Recipe Ratings & Reviews CRUD ----------
  const handleAddReview = async (
    recipe: Recipe,
    input: { rating: number; comment: string; authorName: string }
  ) => {
    const cleanRating = Math.min(5, Math.max(1, Math.round(input.rating)));
    const cleanComment = input.comment.trim().slice(0, 600);
    const cleanAuthor = input.authorName.trim().slice(0, 80) || 'Home Cook';
    const id = makeDocId('rev');
    const now = Date.now();

    if (!cloudEnabled || !uid) {
      const created: RecipeReview = {
        id,
        ownerId: 'local',
        recipeId: recipe.id,
        rating: cleanRating,
        comment: cleanComment,
        authorName: cleanAuthor,
        createdAt: now,
        updatedAt: now,
      };
      setGuestReviews((prev) => [created, ...prev]);
      showToast('Review saved.');
      return;
    }

    const path = `users/${uid}/reviews/${id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'reviews', id), {
        ownerId: uid,
        recipeId: recipe.id,
        rating: cleanRating,
        comment: cleanComment,
        authorName: cleanAuthor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Review saved to your cloud box.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.CREATE,
        path,
        'Could not save your review right now.',
        true
      );
    }
  };

  const handleUpdateReview = async (
    review: RecipeReview,
    input: { rating: number; comment: string }
  ) => {
    const cleanRating = Math.min(5, Math.max(1, Math.round(input.rating)));
    const cleanComment = input.comment.trim().slice(0, 600);

    if (!cloudEnabled || !uid) {
      setGuestReviews((prev) =>
        prev.map((r) =>
          r.id === review.id
            ? { ...r, rating: cleanRating, comment: cleanComment, updatedAt: Date.now() }
            : r
        )
      );
      showToast('Review updated.');
      return;
    }

    const path = `users/${uid}/reviews/${review.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'reviews', review.id), {
        rating: cleanRating,
        comment: cleanComment,
        updatedAt: serverTimestamp(),
      });
      showToast('Review updated.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not update your review right now.',
        true
      );
    }
  };

  const handleDeleteReview = async (review: RecipeReview) => {
    if (!cloudEnabled || !uid) {
      setGuestReviews((prev) => prev.filter((r) => r.id !== review.id));
      showToast('Review deleted.');
      return;
    }
    const path = `users/${uid}/reviews/${review.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'reviews', review.id));
      showToast('Review deleted.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.DELETE,
        path,
        'Could not remove that review right now.',
        true
      );
    }
  };

  // ---------- Notebooks CRUD ----------
  const handleCreateNotebook = async (data: {
    name: string;
    description: string;
    tone: CardTone;
  }) => {
    const id = makeDocId('nb');
    if (!cloudEnabled || !uid) {
      const created: RecipeCollection = {
        id,
        ownerId: 'local',
        name: data.name,
        description: data.description,
        tone: data.tone,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setGuestNotebooks((prev) => [created, ...prev]);
      showToast('Shelf created.');
      return;
    }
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
      showToast('Shelf created.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.CREATE,
        path,
        'Could not create that shelf right now.',
        true
      );
    }
  };

  const handleDeleteNotebook = async (notebook: RecipeCollection) => {
    if (!cloudEnabled || !uid) {
      setGuestNotebooks((prev) => prev.filter((n) => n.id !== notebook.id));
      setGuestRecipes((prev) =>
        prev.map((r) => (r.collectionId === notebook.id ? { ...r, collectionId: '' } : r))
      );
      if (selectedNotebookId === notebook.id) setSelectedNotebookId(null);
      showToast('Shelf removed.');
      return;
    }
    const path = `users/${uid}/collections/${notebook.id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'collections', notebook.id));
      cloudRecipes
        .filter((r) => r.collectionId === notebook.id)
        .forEach((r) => {
          batch.update(doc(db, 'users', uid, 'recipes', r.id), {
            collectionId: '',
            updatedAt: serverTimestamp(),
          });
        });
      await batch.commit();
      if (selectedNotebookId === notebook.id) setSelectedNotebookId(null);
      showToast('Shelf removed.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.DELETE,
        path,
        'Could not remove that shelf right now.'
      );
    }
  };

  // ---------- Grocery CRUD ----------
  const handleAddGroceryItem = async (
    label: string,
    recipeTitle = ''
  ): Promise<{ addedCount: number; mergedCount: number }> => {
    const cleanLabel = label.trim().slice(0, BLUEPRINT_LIMITS.groceryLabelMax);
    if (!cleanLabel) return { addedCount: 0, mergedCount: 0 };
    return applySmartGroceryMerge([{ label: cleanLabel, recipeTitle }]);
  };

  const handleAddIngredientsToGroceries = async (
    items: string[],
    recipeTitle: string
  ): Promise<{ addedCount: number; mergedCount: number }> => {
    const incoming = items
      .map((label) => ({ label: label.trim(), recipeTitle }))
      .filter((entry) => Boolean(entry.label));

    return applySmartGroceryMerge(incoming);
  };

  const applySmartGroceryMerge = async (
    incoming: { label: string; recipeTitle: string }[]
  ): Promise<{ addedCount: number; mergedCount: number }> => {
    const unchecked = activeGroceries.filter((g) => !g.checked);
    const { updates, creates, mergedCount } = computeGroceryMerge(unchecked, incoming);

    if (updates.length === 0 && creates.length === 0) {
      showToast('Those ingredients are already on your market list.');
      return { addedCount: 0, mergedCount: 0 };
    }

    const formatSummary = (added: number, merged: number) => {
      const parts: string[] = [];
      if (added > 0) parts.push(`Added ${added} ${added === 1 ? 'item' : 'items'}`);
      if (merged > 0) {
        parts.push(
          `${parts.length > 0 ? 'and merged' : 'Merged'} ${merged} ${
            merged === 1 ? 'duplicate' : 'duplicates'
          }`
        );
      }
      return `${parts.join(' ')} on your market list.`;
    };

    if (!cloudEnabled || !uid) {
      const now = Date.now();
      const updateMap = new Map(updates.map((u) => [u.item.id, u]));
      const created: GroceryItem[] = creates.map((entry, idx) => ({
        id: makeDocId(`gro${idx}`),
        ownerId: 'local',
        label: entry.label,
        recipeTitle: entry.recipeTitle.slice(0, 100),
        checked: false,
        createdAt: now - idx,
        updatedAt: now - idx,
      }));
      setGuestGroceries((prev) => [
        ...created,
        ...prev.map((g) => {
          const patch = updateMap.get(g.id);
          if (!patch) return g;
          return {
            ...g,
            label: patch.nextLabel,
            recipeTitle: patch.nextRecipeTitle,
            updatedAt: now,
          };
        }),
      ]);
      showToast(formatSummary(created.length, mergedCount));
      return { addedCount: created.length, mergedCount };
    }

    const batch = writeBatch(db);
    updates.forEach((patch) => {
      batch.update(doc(db, 'users', uid, 'groceries', patch.item.id), {
        label: patch.nextLabel,
        recipeTitle: patch.nextRecipeTitle,
        checked: Boolean(patch.item.checked),
        updatedAt: serverTimestamp(),
      });
    });
    creates.forEach((entry) => {
      const id = makeDocId('gro');
      batch.set(doc(db, 'users', uid, 'groceries', id), {
        ownerId: uid,
        label: entry.label,
        recipeTitle: entry.recipeTitle.slice(0, 100),
        checked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      showToast(formatSummary(creates.length, mergedCount));
      return { addedCount: creates.length, mergedCount };
    } catch (error) {
      reportCloudError(
        error,
        OperationType.WRITE,
        `users/${uid}/groceries`,
        'Could not update your market list right now.',
        true
      );
      return { addedCount: 0, mergedCount: 0 };
    }
  };

  const handleSendWeekToGroceries = async (
    plannedRecipes: Recipe[]
  ): Promise<{ addedCount: number; mergedCount: number }> => {
    const incoming: { label: string; recipeTitle: string }[] = [];
    for (const r of plannedRecipes) {
      for (const ing of r.ingredients) {
        const line = formatIngredientLine(ing, 1).trim();
        if (line) {
          incoming.push({ label: line, recipeTitle: r.title });
        }
      }
    }
    return applySmartGroceryMerge(incoming);
  };

  const handleUpdateGroceryItem = async (item: GroceryItem, nextLabel: string) => {
    const cleanLabel = nextLabel.trim().slice(0, BLUEPRINT_LIMITS.groceryLabelMax);
    if (!cleanLabel) return;
    if (!cloudEnabled || !uid) {
      setGuestGroceries((prev) =>
        prev.map((g) =>
          g.id === item.id ? { ...g, label: cleanLabel, updatedAt: Date.now() } : g
        )
      );
      showToast('Updated market list item.');
      return;
    }
    const path = `users/${uid}/groceries/${item.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'groceries', item.id), {
        label: cleanLabel,
        recipeTitle: item.recipeTitle.slice(0, 100),
        checked: Boolean(item.checked),
        updatedAt: serverTimestamp(),
      });
      showToast('Updated market list item.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not update that item right now.',
        true
      );
    }
  };

  const handleLoadStarterGroceries = async () => {
    const existingLabels = new Set(
      activeGroceries.map((g) => g.label.trim().toLowerCase())
    );
    const toAdd = STARTER_GROCERY_ITEMS.map((item) => ({
      id: item.id,
      label: formatGroceryLabel(item.quantity, item.unit, item.name),
      recipeTitle: item.recipeTitle,
    })).filter((item) => !existingLabels.has(item.label.trim().toLowerCase()));

    if (toAdd.length === 0) {
      showToast('All everyday kitchen staples are already on your list.');
      return;
    }

    if (!cloudEnabled || !uid) {
      const now = Date.now();
      const created: GroceryItem[] = toAdd.map((item, idx) => ({
        id: item.id,
        ownerId: 'local',
        label: item.label,
        recipeTitle: item.recipeTitle,
        checked: false,
        createdAt: now - idx * 1000,
        updatedAt: now - idx * 1000,
      }));
      setGuestGroceries((prev) => [...created, ...prev]);
      showToast(`Added ${created.length} kitchen staples to your market list.`);
      return;
    }

    const batch = writeBatch(db);
    toAdd.forEach((item) => {
      batch.set(doc(db, 'users', uid, 'groceries', item.id), {
        ownerId: uid,
        label: item.label,
        recipeTitle: item.recipeTitle,
        checked: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      showToast(`Added ${toAdd.length} kitchen staples to your market list.`);
    } catch (error) {
      reportCloudError(
        error,
        OperationType.WRITE,
        `users/${uid}/groceries`,
        'Could not add kitchen staples right now.',
        true
      );
    }
  };

  const handleToggleGroceryItem = async (item: GroceryItem) => {
    if (!cloudEnabled || !uid) {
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
      reportCloudError(
        error,
        OperationType.UPDATE,
        path,
        'Could not update that item right now.'
      );
    }
  };

  const handleDeleteGroceryItem = async (item: GroceryItem) => {
    if (!cloudEnabled || !uid) {
      setGuestGroceries((prev) => prev.filter((g) => g.id !== item.id));
      return;
    }
    const path = `users/${uid}/groceries/${item.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'groceries', item.id));
    } catch (error) {
      reportCloudError(
        error,
        OperationType.DELETE,
        path,
        'Could not remove that item right now.'
      );
    }
  };

  const handleClearCheckedGroceries = async () => {
    const checked = activeGroceries.filter((g) => g.checked);
    if (checked.length === 0) return;
    if (!cloudEnabled || !uid) {
      setGuestGroceries((prev) => prev.filter((g) => !g.checked));
      showToast('Cleared checked items.');
      return;
    }
    const batch = writeBatch(db);
    checked.forEach((item) => batch.delete(doc(db, 'users', uid, 'groceries', item.id)));
    try {
      await batch.commit();
      showToast('Cleared checked items.');
    } catch (error) {
      reportCloudError(
        error,
        OperationType.DELETE,
        `users/${uid}/groceries`,
        'Could not clear checked items right now.'
      );
    }
  };

  const handleCombineDuplicateGroceries = async (): Promise<{ mergedCount: number }> => {
    const unchecked = activeGroceries.filter((g) => !g.checked);
    const { updates, deleteIds, mergedCount } = consolidateGroceryList(unchecked);
    if (mergedCount === 0) {
      return { mergedCount: 0 };
    }

    if (!cloudEnabled || !uid) {
      const now = Date.now();
      const deleteSet = new Set(deleteIds);
      const updateMap = new Map(updates.map((u) => [u.item.id, u]));
      setGuestGroceries((prev) =>
        prev
          .filter((g) => !deleteSet.has(g.id))
          .map((g) => {
            const patch = updateMap.get(g.id);
            if (!patch) return g;
            return {
              ...g,
              label: patch.nextLabel,
              recipeTitle: patch.nextRecipeTitle,
              updatedAt: now,
            };
          })
      );
      showToast(`Combined ${mergedCount} duplicate ${mergedCount === 1 ? 'item' : 'items'}.`);
      return { mergedCount };
    }

    const batch = writeBatch(db);
    updates.forEach((patch) => {
      batch.update(doc(db, 'users', uid, 'groceries', patch.item.id), {
        label: patch.nextLabel,
        recipeTitle: patch.nextRecipeTitle,
        checked: Boolean(patch.item.checked),
        updatedAt: serverTimestamp(),
      });
    });
    deleteIds.forEach((id) => {
      batch.delete(doc(db, 'users', uid, 'groceries', id));
    });
    try {
      await batch.commit();
      showToast(`Combined ${mergedCount} duplicate ${mergedCount === 1 ? 'item' : 'items'}.`);
      return { mergedCount };
    } catch (error) {
      reportCloudError(
        error,
        OperationType.WRITE,
        `users/${uid}/groceries`,
        'Could not combine duplicate items right now.',
        true
      );
      return { mergedCount: 0 };
    }
  };

  const handleSelectTab = (tab: ActiveTab) => {
    if (incomingShareId || incomingLocalSharePayload) {
      handleExitSharedView();
    }
    setSelectedRecipeId(null);
    setActiveTab(tab);
    if (tab !== 'recipes') {
      setSelectedNotebookId(null);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleMoodShortcut = (mood: 'quick' | 'breakfast' | 'desserts') => {
    setSelectedNotebookId(null);
    setSelectedRecipeId(null);
    setActiveTab('recipes');
    setSearchQuery('');
    setIngredientInput('');
    if (mood === 'quick') {
      setSelectedCategory('All');
      setSelectedDietaryFilters(['quick']);
      setSortBy('quickest');
    } else if (mood === 'breakfast') {
      setSelectedCategory('Breakfast');
      setSelectedDietaryFilters([]);
      setSortBy('newest');
    } else {
      setSelectedCategory('Desserts');
      setSelectedDietaryFilters([]);
      setSortBy('newest');
    }
    document.getElementById('recipe-shelf')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFindRecipesByIngredients = (overrideQuery?: string) => {
    const queryText = (overrideQuery ?? ingredientInput).trim();
    setSelectedNotebookId(null);
    setSelectedRecipeId(null);
    setActiveTab('recipes');
    setSelectedCategory('All');
    setIngredientInput(queryText);
    setSearchQuery(queryText);
    document.getElementById('recipe-shelf')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleDietaryFilter = (filter: DietaryFilter) => {
    setSelectedDietaryFilters((prev) =>
      prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]
    );
  };

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setIngredientInput('');
    setSelectedCategory('All');
    setSelectedDietaryFilters([]);
  };

  const activeNotebookName = selectedNotebookId ? notebookNameMap[selectedNotebookId] : null;
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Cozy evening';
  const cookFirstName = profile?.displayName || user?.displayName?.split(' ')[0] || 'friend';
  const pendingLocalCount = cloudEnabled
    ? guestRecipes.filter((r) => !r.id.startsWith('starter-')).length +
      guestNotebooks.length +
      guestGroceries.filter((g) => !g.id.startsWith('starter-gro-')).length
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-cream text-espresso overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-espresso-btn focus:text-milk focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onAddRecipe={handleOpenAddRecipe}
        groceryUncheckedCount={groceryUncheckedCount}
        favoritesCount={totalFavorites}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-16 space-y-8 sm:space-y-10 focus:outline-none"
      >
        {/* Warm Greeting & Sync Ribbon */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-walnut-line/75 text-xs sm:text-[13px]">
          <div className="text-umber flex items-center gap-2 min-w-0 flex-1">
            {cloudEnabled ? (
              <span className="truncate">
                <span className="font-display-soft text-sm text-espresso">{timeGreeting}, {cookFirstName}.</span>
                <span className="hidden sm:inline text-muted">
                  {' '}· Cloud sync active{user?.email ? ` (${user.email})` : ''}
                </span>
              </span>
            ) : uid ? (
              <span className="truncate">
                <span className="font-display-soft text-sm text-espresso">{timeGreeting}, {cookFirstName}.</span>
                <span className="text-umber"> Verify your email below to unlock cloud sync.</span>
              </span>
            ) : (
              <span className="truncate">
                <span className="font-display-soft text-sm text-espresso">{timeGreeting}.</span>
                <span className="sm:hidden text-umber"> Saved locally.</span>
                <span className="hidden sm:inline text-umber"> All changes stay saved in this browser—sign in to sync everywhere.</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PWAInstallButton />

            {cloudEnabled && pendingLocalCount > 0 && (
              <button
                type="button"
                disabled={syncingLocal}
                onClick={handleSyncLocalToCloud}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-roast-soft text-roast font-medium hover:bg-beige transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                {syncingLocal ? 'Syncing...' : `Move ${pendingLocalCount} local`}
              </button>
            )}

            {uid ? (
              <>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-milk border border-walnut-line text-espresso font-medium hover:bg-oat transition-colors cursor-pointer whitespace-nowrap"
                >
                  <UserIcon className="w-3.5 h-3.5 text-roast" />
                  Profile
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg text-umber hover:text-espresso hover:bg-oat transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openSignInModal('signin')}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-milk border border-walnut-line text-espresso font-medium hover:bg-oat transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-roast" />
                Sign in to sync
              </button>
            )}
          </div>
        </div>

        {/* Email Verification Notice for Newly Signed-Up Email/Password Accounts */}
        {uid && !userEmailVerified && (
          <div
            role="status"
            className="no-print p-4 rounded-2xl bg-roast-soft/75 border border-roast/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-[13px]"
          >
            <div className="flex items-start gap-2.5 text-espresso">
              <MailWarning className="w-4 h-4 text-roast shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Check <strong>{user?.email || 'your inbox'}</strong> and click the verification link to turn on private cloud sync. Anything you add right now stays safely saved in this browser.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={resendingVerification}
                onClick={handleResendVerification}
                className="min-h-[36px] px-3 rounded-xl bg-milk border border-walnut-line text-espresso font-medium hover:bg-oat transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {resendingVerification ? 'Sending...' : 'Resend email'}
              </button>
              <button
                type="button"
                disabled={checkingVerification}
                onClick={handleCheckVerification}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingVerification ? 'animate-spin' : ''}`} />
                {checkingVerification ? 'Checking...' : "I've verified"}
              </button>
            </div>
          </div>
        )}

        {/* Cloud Connection Notice (non-blocking) */}
        {cloudEnabled && cloudSyncError && (
          <div
            role="alert"
            className="no-print px-4 py-3 rounded-xl bg-[#F8E9E6] border border-[#EBCBC5] text-[#7A241C] text-xs sm:text-[13px] flex flex-wrap items-center justify-between gap-3"
          >
            <span>{cloudSyncError}</span>
            <button
              type="button"
              disabled={retryingSync}
              onClick={async () => {
                setRetryingSync(true);
                const result = await testConnection();
                setRetryingSync(false);
                if (result.ok) {
                  setCloudSyncError(null);
                  setSyncRetryKey((k) => k + 1);
                  showToast('Reconnected to cloud sync.');
                } else if (result.reason === 'offline') {
                  setCloudSyncError(
                    'Still unable to reach Cloud Firestore. Check your internet connection and try again.'
                  );
                } else {
                  setCloudSyncError(
                    'Unable to reach Cloud Firestore right now. Your local changes remain safe.'
                  );
                }
              }}
              className="min-h-[32px] px-3 rounded-lg bg-milk border border-[#EBCBC5] text-[#7A241C] font-medium hover:bg-cream cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {retryingSync ? 'Checking...' : 'Retry'}
            </button>
          </div>
        )}

        {/* ---------- SHARED RECIPE VIEW ---------- */}
        {incomingShareId || incomingLocalSharePayload ? (
          sharedLoading ? (
            <div
              role="status"
              aria-live="polite"
              className="py-20 px-6 rounded-3xl bg-milk border border-walnut-line text-center text-sm text-umber animate-pulse"
            >
              Opening shared recipe card...
            </div>
          ) : viewedSharedRecipe ? (
            <SharedRecipeView
              recipe={viewedSharedRecipe}
              shareUrl={
                incomingShareId
                  ? buildCloudShareUrl(incomingShareId)
                  : `${window.location.origin}${window.location.pathname}#shared=${incomingLocalSharePayload}`
              }
              onBack={handleExitSharedView}
              onSaveCopy={handleSaveSharedCopy}
              onAddIngredientsToGroceries={handleAddIngredientsToGroceries}
            />
          ) : sharedNotFound ? (
            <div className="py-16 px-6 rounded-3xl bg-milk border border-walnut-line text-center space-y-4 animate-fade-up">
              <h1 className="font-display text-2xl font-semibold text-espresso">
                This shared recipe link is no longer available
              </h1>
              <p className="text-sm text-umber max-w-md mx-auto">
                The link may have expired, been mistyped, or stopped being shared by its author.
              </p>
              <button
                type="button"
                onClick={handleExitSharedView}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium cursor-pointer"
              >
                Browse Cupboard &amp; Crumb
              </button>
            </div>
          ) : null
        ) : /* ---------- DETAILED RECIPE PAGE ---------- */
        selectedRecipe ? (
          <RecipeDetailView
            recipe={selectedRecipe}
            notebooks={activeNotebooks}
            reviews={reviewsByRecipeId[selectedRecipe.id] ?? []}
            defaultAuthorName={cookFirstName === 'friend' ? 'Home Cook' : cookFirstName}
            isCloudSynced={cloudEnabled}
            isShared={Boolean(sharedBySourceId[selectedRecipe.id])}
            initialPantryQuery={searchQuery}
            onBack={() => setSelectedRecipeId(null)}
            onEdit={(r) => {
              setEditingRecipe(r);
              setEditorOpen(true);
            }}
            onShare={(r) => setShareModalRecipe(r)}
            onDelete={handleDeleteRecipe}
            onToggleFavorite={handleToggleFavorite}
            onMarkCooked={handleMarkCooked}
            onAssignNotebook={handleAssignNotebook}
            onUpdateNotes={handleUpdateRecipeNotes}
            onAddIngredientsToGroceries={handleAddIngredientsToGroceries}
            onAddReview={handleAddReview}
            onUpdateReview={handleUpdateReview}
            onDeleteReview={handleDeleteReview}
          />
        ) : (
          <>
            {/* ---------- RECIPES / FAVOURITES VIEW ---------- */}
            {(activeTab === 'recipes' || activeTab === 'favorites') && (
              <>
                {activeTab === 'recipes' && !selectedNotebookId && (
                  <>
                    {/* Warm Editorial Hero Split */}
                    <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch pt-1 animate-fade-up">
                      <div className="lg:col-span-6 min-w-0 flex flex-col justify-center py-2 lg:py-4">
                        <div className="font-display-soft text-sm sm:text-[15px] text-roast mb-2.5">
                          From your pantry to the table
                        </div>
                        <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold leading-[1.1] tracking-tight text-espresso text-balance mb-4">
                          Turn Your Kitchen Ingredients Into Delicious Meals.
                        </h1>
                        <p className="text-[15px] sm:text-base text-umber leading-relaxed max-w-xl mb-6">
                          Discover cozy, homemade recipes using the ingredients you already have—then save favourites, adjust servings, plan your week, and keep your market list organized.
                        </p>

                        {/* Prominent Pantry Ingredient Search Bar */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleFindRecipesByIngredients();
                          }}
                          className="w-full max-w-xl mb-4"
                          role="search"
                          aria-label="Search recipes by ingredients"
                        >
                          <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-milk border border-walnut-line shadow-[0_12px_28px_-20px_rgba(42,30,22,0.22)] focus-within:border-roast focus-within:ring-2 focus-within:ring-roast/25 transition-[border-color,box-shadow]">
                            <div className="relative flex-1 min-w-0 flex items-center">
                              <Search className="w-4 h-4 text-muted absolute left-3 pointer-events-none shrink-0" />
                              <input
                                type="search"
                                value={ingredientInput}
                                onChange={(e) => setIngredientInput(e.target.value)}
                                placeholder="Try potatoes, tomatoes, onions..."
                                aria-label="What ingredients do you have?"
                                className="w-full min-h-[44px] pl-9 pr-8 bg-transparent text-sm text-espresso placeholder:text-muted focus:outline-none focus-visible:outline-none"
                              />
                              {ingredientInput && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIngredientInput('');
                                    if (searchQuery) setSearchQuery('');
                                  }}
                                  aria-label="Clear ingredients"
                                  className="absolute right-1.5 p-1.5 text-muted hover:text-espresso cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <button
                              type="submit"
                              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-espresso-btn hover:bg-espresso-hover active:scale-[0.99] text-milk text-sm font-medium transition-[background-color,transform] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Find Recipes
                            </button>
                          </div>
                        </form>

                        {/* Quick Pantry Ideas & Write Recipe Action */}
                        <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1.5 text-[11.5px] sm:text-[13px] mb-5">
                          <span className="text-muted">Try:</span>
                          {['potatoes, tomatoes', 'chicken, garlic', 'rice, carrots', 'pasta'].map((sample) => (
                            <button
                              key={sample}
                              type="button"
                              onClick={() => handleFindRecipesByIngredients(sample)}
                              className="font-medium text-espresso underline decoration-walnut-line underline-offset-4 hover:decoration-roast hover:text-roast transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {sample}
                            </button>
                          ))}
                        </div>

                        <div className="pt-4 border-t border-walnut-line/70 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-5 gap-y-2.5 text-xs sm:text-[13px]">
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                            <button
                              type="button"
                              onClick={handleOpenAddRecipe}
                              className="inline-flex items-center gap-1.5 font-medium text-espresso hover:text-roast transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-roast" />
                              Write a recipe
                            </button>

                            {cloudEnabled && cloudRecipes.length === 0 && (
                              <button
                                type="button"
                                disabled={seedingStarters}
                                onClick={handleSeedStarters}
                                className="inline-flex items-center gap-1.5 font-medium text-roast hover:text-espresso transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                {seedingStarters ? 'Adding...' : `Add ${STARTER_RECIPES.length} homemade recipes`}
                              </button>
                            )}

                            {cloudEnabled && missingCloudStarters.length > 0 && (
                              <button
                                type="button"
                                disabled={seedingStarters}
                                onClick={handleAddMissingStarters}
                                className="inline-flex items-center gap-1.5 font-medium text-roast hover:text-espresso transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                {seedingStarters
                                  ? 'Adding...'
                                  : `Add ${missingCloudStarters.length} new dishes`}
                              </button>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <span className="text-walnut-line hidden sm:inline mr-2" aria-hidden="true">|</span>
                            <span className="text-muted whitespace-nowrap">In the mood for</span>
                            <button
                              type="button"
                              onClick={() => handleMoodShortcut('quick')}
                              className="font-medium text-espresso underline decoration-walnut-line underline-offset-4 hover:decoration-roast hover:text-roast transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Quick
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoodShortcut('breakfast')}
                              className="font-medium text-espresso underline decoration-walnut-line underline-offset-4 hover:decoration-roast hover:text-roast transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Breakfast
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoodShortcut('desserts')}
                              className="font-medium text-espresso underline decoration-walnut-line underline-offset-4 hover:decoration-roast hover:text-roast transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Dessert
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-6 min-w-0 p-2.5 bg-milk border border-walnut-line rounded-[26px] shadow-[0_10px_28px_-22px_rgba(42,30,22,0.16)] flex">
                        <div className="relative w-full min-h-[240px] sm:min-h-[300px] lg:min-h-[380px] rounded-[18px] overflow-hidden bg-oat">
                          <img
                            src={HERO_IMAGE_PATH}
                            alt="Warm sunlit wooden cafe table with sourdough toast, oat latte, figs, and a handwritten recipe card"
                            loading="eager"
                            fetchPriority="high"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </section>

                    {/* Quiet Editorial Kitchen Overview Strip */}
                    {!searchQuery && selectedCategory === 'All' && selectedDietaryFilters.length === 0 && (
                      <section
                        aria-label="Kitchen overview"
                        className="bg-milk border border-walnut-line rounded-2xl overflow-hidden animate-fade-up"
                      >
                        <div className="grid grid-cols-2 lg:grid-cols-4">
                          <button
                            type="button"
                            onClick={() => {
                              document
                                .getElementById('recipe-shelf')
                                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className="p-4 sm:p-5 text-left hover:bg-cream/65 transition-colors cursor-pointer min-w-0 border-b lg:border-b-0 border-r border-walnut-line/75"
                          >
                            <div className="text-xs font-medium text-muted">Total recipes</div>
                            <div className="font-display text-2xl sm:text-[28px] font-semibold text-espresso tabular-nums mt-0.5 leading-tight">
                              {activeRecipes.length}
                            </div>
                            <div className="text-[11.5px] text-umber mt-1 truncate">
                              Saved in your box
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSelectTab('favorites')}
                            className="p-4 sm:p-5 text-left hover:bg-cream/65 transition-colors cursor-pointer min-w-0 border-b lg:border-b-0 lg:border-r border-walnut-line/75"
                          >
                            <div className="text-xs font-medium text-muted">Favourites</div>
                            <div className="font-display text-2xl sm:text-[28px] font-semibold text-roast tabular-nums mt-0.5 leading-tight">
                              {totalFavorites}
                            </div>
                            <div className="text-[11.5px] text-umber mt-1 truncate">
                              {totalFavorites === 0 ? 'Tap heart to save dishes' : 'Go-to home favourites'}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSelectTab('planner')}
                            className="p-4 sm:p-5 text-left hover:bg-cream/65 transition-colors cursor-pointer min-w-0 border-r border-walnut-line/75"
                          >
                            <div className="text-xs font-medium text-muted">Meal plan</div>
                            <div className="font-display text-2xl sm:text-[28px] font-semibold text-sage tabular-nums mt-0.5 leading-tight">
                              {mealPlanSummary.count}
                            </div>
                            <div className="text-[11.5px] text-umber mt-1 truncate">
                              {mealPlanSummary.nextLabel || 'Plan your week ahead'}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSelectTab('groceries')}
                            className="p-4 sm:p-5 text-left hover:bg-cream/65 transition-colors cursor-pointer min-w-0"
                          >
                            <div className="text-xs font-medium text-muted">Market list</div>
                            <div className="font-display text-2xl sm:text-[28px] font-semibold text-espresso tabular-nums mt-0.5 leading-tight">
                              {groceryUncheckedCount}
                            </div>
                            <div className="text-[11.5px] text-umber mt-1 truncate">
                              {groceryUncheckedCount === 0 ? 'Pantry all stocked' : 'Items left to pick up'}
                            </div>
                          </button>
                        </div>

                        {recentlyAddedRecipes.length > 0 && (
                          <div className="px-4 sm:px-5 py-3 bg-cream/55 border-t border-walnut-line/75 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
                            <span className="text-[11.5px] font-medium text-muted shrink-0">
                              Recently added
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                              {recentlyAddedRecipes.map((rec) => (
                                <button
                                  key={rec.id}
                                  type="button"
                                  onClick={() => setSelectedRecipeId(rec.id)}
                                  className="inline-flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-lg hover:bg-oat/75 text-xs text-espresso transition-colors cursor-pointer max-w-full"
                                >
                                  <span className="w-6 h-6 rounded-md overflow-hidden shrink-0 bg-oat">
                                    <RecipePhoto
                                      title={rec.title}
                                      category={rec.category}
                                      photoKey={rec.photoKey}
                                      photoUrl={rec.photoUrl}
                                      cardTone={rec.cardTone}
                                      aspectClassName="aspect-square"
                                      priority
                                    />
                                  </span>
                                  <span className="font-medium truncate max-w-[160px]">
                                    {rec.title}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </section>
                    )}

                    {/* Everyday Dishes to Start With (8 curated everyday staples, zero duplicates below) */}
                    {showEverydaySection && (
                      <section
                        aria-labelledby="pantry-suggestions-heading"
                        className="space-y-5 pt-2 animate-fade-up"
                      >
                        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-walnut-line/70">
                          <div>
                            <h2
                              id="pantry-suggestions-heading"
                              className="font-display text-2xl sm:text-[28px] font-semibold text-espresso tracking-tight"
                            >
                              Everyday dishes to start with
                            </h2>
                            <p className="text-sm text-umber mt-1">
                              Practical homemade recipes made from familiar pantry staples—save favourites or open any dish to start cooking.
                            </p>
                          </div>
                          {shelfRecipes.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                document
                                  .getElementById('recipe-shelf')
                                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                              }
                              className="text-xs sm:text-[13px] font-medium text-roast hover:text-espresso underline underline-offset-4 cursor-pointer whitespace-nowrap"
                            >
                              More recipes below ({shelfRecipes.length})
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                          {everydaySuggestions.map(({ recipe, eyebrow }) => {
                            const mins = (recipe.prepMinutes || 0) + (recipe.cookMinutes || 0);
                            const ingredientCount = recipe.ingredients.length;
                            const diffLabel = formatDifficultyLabel(recipe.difficulty);
                            return (
                              <article
                                key={recipe.id}
                                className="group flex flex-col h-full bg-milk border border-walnut-line/90 rounded-[22px] p-2.5 pb-4 transition-[box-shadow,border-color] duration-200 hover:border-caramel/45 hover:shadow-[0_8px_20px_-16px_rgba(42,30,22,0.16)] min-w-0"
                              >
                                <div className="relative rounded-[14px] overflow-hidden bg-oat">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecipeId(recipe.id)}
                                    className="block w-full text-left cursor-pointer"
                                    aria-label={`View recipe: ${recipe.title}`}
                                  >
                                    <RecipePhoto
                                      title={recipe.title}
                                      category={recipe.category}
                                      photoKey={recipe.photoKey}
                                      photoUrl={recipe.photoUrl}
                                      cardTone={recipe.cardTone}
                                      aspectClassName="aspect-[4/3]"
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleFavorite(recipe);
                                    }}
                                    aria-label={
                                      recipe.isFavorite
                                        ? `Remove ${recipe.title} from favourites`
                                        : `Save ${recipe.title} to favourites`
                                    }
                                    aria-pressed={recipe.isFavorite}
                                    className={`absolute top-2.5 right-2.5 min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center backdrop-blur-md transition-[background-color,color,transform] active:scale-95 cursor-pointer ${
                                      recipe.isFavorite
                                        ? 'bg-milk/95 text-roast shadow-sm'
                                        : 'bg-espresso/32 text-milk hover:bg-milk/95 hover:text-espresso'
                                    }`}
                                  >
                                    <Heart
                                      className="w-4 h-4"
                                      fill={recipe.isFavorite ? 'currentColor' : 'none'}
                                      strokeWidth={1.9}
                                    />
                                  </button>
                                </div>

                                <div className="flex flex-col flex-1 px-2 pt-3.5 min-w-0">
                                  <div className="text-[11px] font-medium text-roast mb-1 truncate">
                                    {eyebrow !== recipe.title ? `${eyebrow} · ${recipe.category}` : recipe.category}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecipeId(recipe.id)}
                                    className="text-left cursor-pointer min-w-0"
                                  >
                                    <h3 className="font-display text-[18px] font-semibold text-espresso group-hover:text-roast transition-colors leading-snug line-clamp-1">
                                      {recipe.title}
                                    </h3>
                                  </button>

                                  <dl className="mt-2.5 mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted tabular-nums">
                                    <div>
                                      <dt className="sr-only">Cooking time</dt>
                                      <dd>{mins > 0 ? formatMinutes(mins) : 'No cook'}</dd>
                                    </div>
                                    <span aria-hidden="true">·</span>
                                    <div>
                                      <dt className="sr-only">Difficulty</dt>
                                      <dd>{diffLabel}</dd>
                                    </div>
                                    <span aria-hidden="true">·</span>
                                    <div>
                                      <dt className="sr-only">Ingredients</dt>
                                      <dd>
                                        {ingredientCount} {ingredientCount === 1 ? 'ingredient' : 'ingredients'}
                                      </dd>
                                    </div>
                                  </dl>

                                  <button
                                    type="button"
                                    onClick={() => setSelectedRecipeId(recipe.id)}
                                    className="mt-auto w-full min-h-[40px] px-4 rounded-xl bg-oat/85 hover:bg-espresso-btn hover:text-milk text-espresso text-xs sm:text-[13px] font-medium transition-colors cursor-pointer"
                                  >
                                    View Recipe
                                  </button>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    )}
                  </>
                )}

                {/* Favourites / Shelf Sub-Header */}
                {(activeTab === 'favorites' || activeNotebookName) && (
                  <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-walnut-line animate-fade-up">
                    <div>
                      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
                        {activeTab === 'favorites' ? 'Saved Favourites' : activeNotebookName}
                      </h1>
                      <p className="text-sm text-umber mt-1 tabular-nums">
                        {visibleRecipes.length} {visibleRecipes.length === 1 ? 'recipe' : 'recipes'}
                      </p>
                    </div>
                    {activeNotebookName && (
                      <button
                        type="button"
                        onClick={() => setSelectedNotebookId(null)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-oat hover:bg-beige text-espresso text-xs font-medium cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Show all recipes
                      </button>
                    )}
                  </div>
                )}

                {/* Search, Sort & Category Filter Toolbar */}
                <section id="recipe-shelf" className="space-y-4 scroll-mt-28 lg:scroll-mt-20">
                  <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 min-w-0 max-w-md">
                      <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setIngredientInput(e.target.value);
                        }}
                        placeholder="Search by recipe name or ingredients..."
                        aria-label="Search by recipe name or ingredients"
                        className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setIngredientInput('');
                          }}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-espresso cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                      <span className="text-xs text-muted tabular-nums">
                        {searchQuery || selectedCategory !== 'All' || selectedDietaryFilters.length > 0
                          ? `${visibleRecipes.length} ${visibleRecipes.length === 1 ? 'match' : 'matches'}`
                          : `${activeRecipes.length} ${activeRecipes.length === 1 ? 'recipe' : 'recipes'}${
                              totalFavorites > 0 ? ` · ${totalFavorites} saved` : ''
                            }`}
                      </span>
                      <div className="flex items-center gap-2">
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
                          <option value="oldest">Oldest first</option>
                          <option value="quickest">Cooking time (quickest)</option>
                          <option value="highest-rated">Highest rated</option>
                          <option value="most-cooked">Most cooked</option>
                          <option value="title">Recipe name (A–Z)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Category Filter Strip: All, Breakfast, Lunch, Dinner, Snacks, Desserts */}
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
                          className={`min-h-[38px] px-4 rounded-xl text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-espresso-btn text-milk shadow-sm'
                              : 'bg-oat/85 text-umber hover:bg-beige hover:text-espresso'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dietary Filter Controls: Vegetarian, Dairy-Free, Quick Meals */}
                  <div
                    className="flex flex-wrap items-center gap-2"
                    role="group"
                    aria-label="Filter by dietary preference"
                  >
                    <span className="text-xs text-muted mr-0.5">Dietary:</span>
                    {DIETARY_FILTERS.map((filter) => {
                      const active = selectedDietaryFilters.includes(filter.id);
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          aria-pressed={active}
                          title={filter.description}
                          onClick={() => toggleDietaryFilter(filter.id)}
                          className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-sage-soft border-sage/45 text-sage'
                              : 'bg-milk border-walnut-line text-umber hover:border-caramel/50 hover:text-espresso'
                          }`}
                        >
                          {filter.label}
                        </button>
                      );
                    })}
                    {selectedDietaryFilters.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDietaryFilters([])}
                        className="text-xs font-medium text-roast hover:text-espresso underline underline-offset-4 ml-1 cursor-pointer whitespace-nowrap"
                      >
                        Clear dietary
                      </button>
                    )}
                  </div>
                  {/* Active Ingredient Filter Banner */}
                  {activeSearchTerms.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-sage-soft/75 border border-sage/20 text-xs sm:text-[13px] text-espresso">
                      <span className="min-w-0">
                        Filtering by ingredients:{' '}
                        <span className="font-semibold text-sage">
                          {activeSearchTerms.join(', ')}
                        </span>
                        {activeSearchTerms.length > 1 && ' · Best matches first'}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearAllFilters}
                        className="font-medium text-roast hover:text-espresso underline underline-offset-4 whitespace-nowrap cursor-pointer"
                      >
                        Clear filter
                      </button>
                    </div>
                  )}

                  {/* Recently Viewed Recipes Section (editorial grid, only when not filtering) */}
                  {activeTab === 'recipes' &&
                    !selectedNotebookId &&
                    !searchQuery &&
                    selectedCategory === 'All' &&
                    selectedDietaryFilters.length === 0 &&
                    recentRecipes.length > 0 && (
                      <section
                        aria-labelledby="recently-viewed-heading"
                        className="pt-4 border-t border-walnut-line/70 space-y-3"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <h2
                              id="recently-viewed-heading"
                              className="font-display text-lg sm:text-xl font-semibold text-espresso"
                            >
                              Recently viewed recipes
                            </h2>
                            <p className="text-xs text-muted mt-0.5">
                              Jump back into dishes you opened recently
                              {cloudEnabled ? ' · Synced across your signed-in devices.' : '.'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleClearRecent}
                            className="text-xs text-muted hover:text-espresso underline underline-offset-4 cursor-pointer whitespace-nowrap"
                          >
                            Clear history
                          </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                          {recentRecipes.map((rec) => {
                            const mins = (rec.prepMinutes || 0) + (rec.cookMinutes || 0);
                            return (
                              <button
                                key={rec.id}
                                type="button"
                                onClick={() => setSelectedRecipeId(rec.id)}
                                className="group text-left p-2 rounded-2xl bg-milk border border-walnut-line/85 hover:border-caramel/50 transition-colors cursor-pointer min-w-0 flex flex-col"
                              >
                                <div className="rounded-xl overflow-hidden mb-2 bg-oat">
                                  <RecipePhoto
                                    title={rec.title}
                                    category={rec.category}
                                    photoKey={rec.photoKey}
                                    photoUrl={rec.photoUrl}
                                    cardTone={rec.cardTone}
                                    aspectClassName="aspect-[4/3]"
                                  />
                                </div>
                                <div className="px-0.5 min-w-0">
                                  <div className="font-display text-sm font-semibold text-espresso group-hover:text-roast transition-colors truncate">
                                    {rec.title}
                                  </div>
                                  <div className="text-[11px] text-muted tabular-nums truncate mt-0.5">
                                    {mins > 0 ? formatMinutes(mins) : 'No cook'} · {formatDifficultyLabel(rec.difficulty)}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    )}
                </section>

                {/* Recipe Photo Card Grid */}
                {dataLoading && cloudEnabled ? (
                  <div
                    role="status"
                    aria-label="Loading recipes"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="bg-milk border border-walnut-line rounded-[22px] p-2.5 overflow-hidden animate-pulse"
                      >
                        <div className="aspect-[4/3] bg-oat rounded-[14px]" />
                        <div className="p-3.5 space-y-3">
                          <div className="h-3 w-24 bg-oat rounded" />
                          <div className="h-5 w-3/4 bg-oat rounded" />
                          <div className="h-3 w-full bg-oat rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : visibleRecipes.length === 0 ? (
                  <div className="py-16 px-6 rounded-2xl bg-milk border border-walnut-line text-center space-y-4 animate-fade-up">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-oat flex items-center justify-center text-muted">
                      {activeTab === 'favorites' ? (
                        <Heart className="w-5 h-5" />
                      ) : (
                        <UtensilsCrossed className="w-5 h-5" />
                      )}
                    </div>

                    <div>
                      <h2 className="font-display text-xl font-semibold text-espresso mb-1.5">
                        {activeRecipes.length === 0 && cloudEnabled
                          ? 'Your cloud recipe box is empty'
                          : activeTab === 'favorites' && totalFavorites === 0
                            ? 'No favourites saved yet'
                            : 'No recipes match those filters'}
                      </h2>
                      <p className="text-sm text-umber max-w-md mx-auto">
                        {activeRecipes.length === 0 && cloudEnabled
                          ? `Write your first recipe from scratch, or add our ${STARTER_RECIPES.length} homemade dishes to begin.`
                          : activeTab === 'favorites' && totalFavorites === 0
                            ? 'Tap the heart on any recipe card to keep it right here.'
                            : 'Try searching for a different ingredient or switching back to All categories.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      {activeRecipes.length === 0 && cloudEnabled ? (
                        <>
                          <button
                            type="button"
                            onClick={handleOpenAddRecipe}
                            className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-espresso-btn text-milk text-sm font-medium cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            Write first recipe
                          </button>
                          <button
                            type="button"
                            disabled={seedingStarters}
                            onClick={handleSeedStarters}
                            className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-oat hover:bg-beige text-espresso text-sm font-medium cursor-pointer"
                          >
                            <BookOpen className="w-4 h-4 text-roast" />
                            {seedingStarters ? 'Adding...' : `Add ${STARTER_RECIPES.length} homemade recipes`}
                          </button>
                        </>
                      ) : (searchQuery || selectedCategory !== 'All' || selectedDietaryFilters.length > 0) ? (
                        <button
                          type="button"
                          onClick={handleClearAllFilters}
                          className="min-h-[42px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-sm font-medium cursor-pointer"
                        >
                          Clear filters
                        </button>
                      ) : (
                        activeTab === 'favorites' && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('recipes')}
                            className="min-h-[42px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-sm font-medium cursor-pointer"
                          >
                            Browse all recipes
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {showEverydaySection && shelfRecipes.length > 0 && (
                      <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-espresso tracking-tight">
                          More from your recipe box
                        </h2>
                        <span className="text-xs text-muted tabular-nums">
                          {shelfRecipes.length} more {shelfRecipes.length === 1 ? 'dish' : 'dishes'}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {shelfRecipes.map((recipe) => {
                        const matched = ingredientMatchMap[recipe.id];
                        const analysis = ingredientAnalysisMap[recipe.id];
                        const matchedLabel =
                          activeSearchTerms.length > 0 && matched?.length
                            ? activeSearchTerms.length > 1
                              ? `Matches ${matched.length}/${activeSearchTerms.length} searched`
                              : `Contains ${matched[0]}`
                            : undefined;

                        let matchSummary: CardMatchSummary | undefined;
                        if (activeSearchTerms.length > 0 && analysis) {
                          const missingItems = analysis.missingIngredientIndexes.map(
                            (idx) => recipe.ingredients[idx]
                          );
                          const previewNames = missingItems
                            .slice(0, 3)
                            .map((ing) => ing.name.split(',')[0].trim())
                            .join(', ');
                          const extraCount = missingItems.length - 3;
                          matchSummary = {
                            haveCount: analysis.matchedIngredientIndexes.length,
                            totalCount: recipe.ingredients.length,
                            missingCount: missingItems.length,
                            missingPreview:
                              extraCount > 0 ? `${previewNames} (+${extraCount} more)` : previewNames,
                            missingLines: missingItems
                              .map((ing) => formatIngredientLine(ing, 1))
                              .filter(Boolean),
                          };
                        }

                        return (
                          <RecipeCard
                            key={recipe.id}
                            recipe={recipe}
                            notebookName={recipe.collectionId ? notebookNameMap[recipe.collectionId] : undefined}
                            matchedLabel={matchedLabel}
                            matchSummary={matchSummary}
                            reviewSummary={reviewSummaryByRecipeId[recipe.id]}
                            onAddMissingToGroceries={handleAddIngredientsToGroceries}
                            onOpen={(r) => setSelectedRecipeId(r.id)}
                            onEdit={(r) => {
                              setEditingRecipe(r);
                              setEditorOpen(true);
                            }}
                            onToggleFavorite={handleToggleFavorite}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ---------- SHELVES / NOTEBOOKS VIEW ---------- */}
            {activeTab === 'notebooks' && (
              <NotebooksView
                notebooks={activeNotebooks}
                recipes={activeRecipes}
                isSignedIn={cloudEnabled}
                onCreateNotebook={handleCreateNotebook}
                onDeleteNotebook={handleDeleteNotebook}
                onOpenNotebook={(collectionId) => {
                  setSelectedNotebookId(collectionId);
                  setSelectedCategory('All');
                  setActiveTab('recipes');
                }}
              />
            )}

            {/* ---------- WEEKLY MEAL PLANNER VIEW ---------- */}
            {activeTab === 'planner' && (
              <MealPlannerView
                recipes={activeRecipes}
                mealPlan={mealPlan}
                isCloudSynced={cloudEnabled}
                onAssignSlot={handleAssignMealSlot}
                onRemoveSlot={handleRemoveMealSlot}
                onClearWeek={handleClearMealWeek}
                onOpenRecipe={(r) => setSelectedRecipeId(r.id)}
                onSendWeekToGroceries={handleSendWeekToGroceries}
              />
            )}

            {/* ---------- MARKET LIST VIEW ---------- */}
            {activeTab === 'groceries' && (
              <GroceriesView
                items={activeGroceries}
                duplicateCount={duplicateGroceryCount}
                onAddItem={(label, recipeTitle) => handleAddGroceryItem(label, recipeTitle)}
                onUpdateItem={handleUpdateGroceryItem}
                onToggleItem={handleToggleGroceryItem}
                onDeleteItem={handleDeleteGroceryItem}
                onClearChecked={handleClearCheckedGroceries}
                onCombineDuplicates={handleCombineDuplicateGroceries}
                onLoadStarterStaples={handleLoadStarterGroceries}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-walnut-line bg-cream py-7 sm:py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted">
          <span className="font-display text-sm text-espresso font-medium">
            Cupboard &amp; Crumb
          </span>
          <span>Made for slow mornings, warm kitchens, and well-worn recipes.</span>
        </div>
      </footer>

      {/* Recipe Creator / Editor Modal */}
      {editorOpen && (
        <RecipeEditorModal
          initialRecipe={editingRecipe}
          notebooks={activeNotebooks}
          cloudUploadUid={cloudEnabled && uid ? uid : null}
          onClose={() => {
            setEditorOpen(false);
            setEditingRecipe(null);
          }}
          onSave={(draft) => handleSaveRecipe(draft, editingRecipe?.id)}
        />
      )}

      {/* Sign In / Create Account / Reset Password Modal */}
      {authModalOpen && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(message) => showToast(message)}
        />
      )}

      {/* User Profile Modal */}
      {profileModalOpen && uid && (
        <ProfileModal
          profile={profile}
          displayNameFallback={user?.displayName || 'Home Cook'}
          email={user?.email || ''}
          emailVerified={userEmailVerified}
          totalRecipes={activeRecipes.length}
          totalFavorites={totalFavorites}
          totalCooked={totalCookedCount}
          totalShared={cloudShares.length}
          onSaveProfile={handleSaveProfile}
          onSignOut={handleSignOut}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      {/* Share Recipe Modal */}
      {shareModalRecipe && (
        <ShareRecipeModal
          recipe={shareModalRecipe}
          authorName={profile?.displayName || user?.displayName?.split(' ')[0] || ''}
          cloudEnabled={cloudEnabled}
          existingShare={sharedBySourceId[shareModalRecipe.id] ?? null}
          onCreateOrUpdateShare={handleCreateOrUpdateShare}
          onRevokeShare={handleRevokeShare}
          onClose={() => setShareModalRecipe(null)}
        />
      )}

      {/* Offline Status Indicator */}
      <OfflineIndicator />

      {/* Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-espresso text-milk text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate animate-fade-up"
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
