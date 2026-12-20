import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChefHat,
  Heart,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  ShoppingBasket,
  Star,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatDifficultyLabel,
  type Recipe,
  type RecipeCollection,
  type RecipeReview,
} from '../types/recipe';
import { formatIngredientLine, formatMinutes, scaleAmount } from '../lib/scaling';
import { analyzeRecipeIngredients, parsePantryTerms } from '../lib/grocery';
import { estimateRecipeNutrition } from '../lib/nutrition';
import { RecipePhoto } from './RecipePhoto';
import { CookingModeModal } from './CookingModeModal';
import { RecipeReviewsSection } from './RecipeReviewsSection';

interface RecipeDetailViewProps {
  recipe: Recipe;
  notebooks: RecipeCollection[];
  reviews?: RecipeReview[];
  defaultAuthorName?: string;
  isCloudSynced?: boolean;
  isShared?: boolean;
  initialPantryQuery?: string;
  onBack: () => void;
  onEdit: (recipe: Recipe) => void;
  onShare: (recipe: Recipe) => void;
  onDelete: (recipe: Recipe) => Promise<void>;
  onToggleFavorite: (recipe: Recipe) => void;
  onMarkCooked: (recipe: Recipe) => void;
  onAssignNotebook: (recipe: Recipe, collectionId: string) => void;
  onUpdateNotes: (recipe: Recipe, notes: string) => Promise<void>;
  onAddIngredientsToGroceries: (
    items: string[],
    recipeTitle: string
  ) => Promise<{ addedCount: number; mergedCount: number }>;
  onAddReview?: (
    recipe: Recipe,
    input: { rating: number; comment: string; authorName: string }
  ) => Promise<void>;
  onUpdateReview?: (
    review: RecipeReview,
    input: { rating: number; comment: string }
  ) => Promise<void>;
  onDeleteReview?: (review: RecipeReview) => Promise<void>;
}

const TIMER_PRESETS = [5, 10, 15, 25, 45];

function playKitchenChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.75);
  } catch {
    // Audio playback optional
  }
}

export function RecipeDetailView({
  recipe,
  notebooks,
  reviews = [],
  defaultAuthorName = 'Home Cook',
  isCloudSynced = false,
  isShared = false,
  initialPantryQuery = '',
  onBack,
  onEdit,
  onShare,
  onDelete,
  onToggleFavorite,
  onMarkCooked,
  onAssignNotebook,
  onUpdateNotes,
  onAddIngredientsToGroceries,
  onAddReview,
  onUpdateReview,
  onDeleteReview,
}: RecipeDetailViewProps) {
  const [targetServings, setTargetServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [groceryFeedback, setGroceryFeedback] = useState<string | null>(null);
  const [groceryIsError, setGroceryIsError] = useState(false);
  const [addingGroceries, setAddingGroceries] = useState(false);
  const [cookingModeOpen, setCookingModeOpen] = useState(false);

  const [pantryQuery, setPantryQuery] = useState(initialPantryQuery);
  const pantryTerms = parsePantryTerms(pantryQuery);
  const pantryAnalysis = analyzeRecipeIngredients(recipe, pantryTerms);
  const hasPantryCheck = pantryTerms.length > 0;
  const matchedIdxSet = new Set(pantryAnalysis.matchedIngredientIndexes);
  const missingIdxSet = new Set(pantryAnalysis.missingIngredientIndexes);

  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState(recipe.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);

  const [timerSecondsLeft, setTimerSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');

  useEffect(() => {
    setTargetServings(recipe.servings);
    setCheckedIngredients({});
    setDoneSteps({});
    setConfirmDelete(false);
    setGroceryFeedback(null);
    setGroceryIsError(false);
    setCookingModeOpen(false);
    setPantryQuery(initialPantryQuery);
    setEditingNotes(false);
    setNotesDraft(recipe.notes || '');
    setNotesError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Only reset local cooking state and scroll when opening a different recipe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe.id]);

  useEffect(() => {
    if (!editingNotes) {
      setNotesDraft(recipe.notes || '');
    }
  }, [recipe.notes, editingNotes]);

  useEffect(() => {
    setPantryQuery(initialPantryQuery);
  }, [initialPantryQuery]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerFinished(true);
          playKitchenChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const factor = recipe.servings > 0 ? targetServings / recipe.servings : 1;
  const totalMinutes = (recipe.prepMinutes || 0) + (recipe.cookMinutes || 0);
  const completedStepCount = Object.values(doneSteps).filter(Boolean).length;
  const progressPct =
    recipe.steps.length > 0 ? Math.round((completedStepCount / recipe.steps.length) * 100) : 0;

  const nutritionEstimate = useMemo(
    () => estimateRecipeNutrition(recipe, targetServings),
    [recipe, targetServings]
  );

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  }, [reviews]);

  const startTimerMinutes = (minutes: number) => {
    const clamped = Math.min(240, Math.max(1, Math.round(minutes)));
    setTimerFinished(false);
    setTimerSecondsLeft(clamped * 60);
    setTimerRunning(true);
  };

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleAddToGroceries = async () => {
    const itemsToSend = recipe.ingredients
      .filter((_, idx) => {
        if (checkedIngredients[idx]) return false;
        if (hasPantryCheck && matchedIdxSet.has(idx)) return false;
        return true;
      })
      .map((ing) => formatIngredientLine(ing, factor))
      .filter(Boolean);

    if (itemsToSend.length === 0) {
      setGroceryIsError(false);
      setGroceryFeedback(
        hasPantryCheck
          ? 'You already have all the listed ingredients.'
          : 'Every ingredient is already checked off.'
      );
      return;
    }

    setGroceryIsError(false);
    setAddingGroceries(true);
    try {
      const { addedCount, mergedCount } = await onAddIngredientsToGroceries(itemsToSend, recipe.title);
      if (addedCount === 0 && mergedCount === 0) {
        setGroceryFeedback('All unchecked ingredients are already on your market list.');
      } else {
        const parts: string[] = [];
        if (addedCount > 0) parts.push(`Added ${addedCount} ${addedCount === 1 ? 'item' : 'items'}`);
        if (mergedCount > 0) {
          parts.push(
            `${parts.length > 0 ? 'and merged' : 'Merged'} ${mergedCount} ${
              mergedCount === 1 ? 'duplicate' : 'duplicates'
            }`
          );
        }
        setGroceryFeedback(`${parts.join(' ')} on your market list.`);
      }
    } catch {
      setGroceryIsError(true);
      setGroceryFeedback('Could not update your market list right now.');
    } finally {
      setAddingGroceries(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    setNotesError(null);
    try {
      await onUpdateNotes(recipe, notesDraft.trim().slice(0, 1200));
      setEditingNotes(false);
    } catch {
      setNotesError('Could not save notes right now. Please try again.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(recipe);
      onBack();
    } catch {
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className="animate-fade-up space-y-6 print-reset">
      {/* Breadcrumb & Page Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-walnut-line">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[42px] px-3.5 -ml-2 rounded-xl text-sm font-medium text-umber hover:text-espresso hover:bg-oat/70 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to recipes</span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(recipe)}
            aria-label={recipe.isFavorite ? 'Remove from favourites' : 'Save to favourites'}
            aria-pressed={recipe.isFavorite}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              recipe.isFavorite
                ? 'bg-roast-soft text-roast'
                : 'bg-milk border border-walnut-line text-espresso hover:bg-oat'
            }`}
          >
            <Heart className="w-4 h-4" fill={recipe.isFavorite ? 'currentColor' : 'none'} />
            <span className="hidden sm:inline">{recipe.isFavorite ? 'Favourited' : 'Favourite'}</span>
          </button>

          <button
            type="button"
            onClick={() => onShare(recipe)}
            aria-label="Share recipe"
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              isShared
                ? 'bg-sage-soft text-sage border border-sage/20 hover:opacity-90'
                : 'bg-milk border border-walnut-line text-espresso hover:bg-oat'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">{isShared ? 'Shared' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print recipe"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-milk border border-walnut-line text-espresso hover:bg-oat text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden md:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(recipe)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
        </div>
      </div>

      {/* Main Editorial Spread Card */}
      <div className="bg-milk border border-walnut-line rounded-3xl overflow-hidden shadow-[0_14px_38px_-24px_rgba(42,30,22,0.2)] print-reset">
        {/* Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-walnut-line">
          <div className="lg:col-span-6 p-3 sm:p-4 lg:p-5 bg-cream/60 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-walnut-line/70">
              <RecipePhoto
                title={recipe.title}
                category={recipe.category}
                photoKey={recipe.photoKey}
                photoUrl={recipe.photoUrl}
                cardTone={recipe.cardTone}
                aspectClassName="aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[380px]"
                priority
              />
            </div>
          </div>

          <div className="lg:col-span-6 p-6 sm:p-9 lg:p-11 flex flex-col justify-center bg-milk">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display-soft text-sm text-roast mb-2">
              <span>
                {recipe.category} · {formatDifficultyLabel(recipe.difficulty)}
                {recipe.source ? ` · ${recipe.source}` : ''}
              </span>
              {reviews.length > 0 && (
                <span className="inline-flex items-center gap-1 text-espresso font-medium tabular-nums">
                  <span aria-hidden="true" className="text-muted">·</span>
                  <Star className="w-3.5 h-3.5 text-roast" fill="currentColor" strokeWidth={1.8} />
                  {averageRating.toFixed(1)}
                  <span className="text-xs text-muted font-normal">
                    ({reviews.length})
                  </span>
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso leading-[1.14] text-balance mb-3.5">
              {recipe.title}
            </h1>

            {recipe.subtitle && (
              <p className="text-[15.5px] leading-relaxed text-umber mb-7 max-w-lg">
                {recipe.subtitle}
              </p>
            )}

            {/* 4-Metric Recipe Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-walnut-line mb-6">
              <div>
                <div className="text-xs text-muted mb-0.5">Prep</div>
                <div className="text-sm font-semibold text-espresso tabular-nums">
                  {formatMinutes(recipe.prepMinutes)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted mb-0.5">Cook</div>
                <div className="text-sm font-semibold text-espresso tabular-nums">
                  {formatMinutes(recipe.cookMinutes)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted mb-0.5">Total</div>
                <div className="text-sm font-semibold text-espresso tabular-nums">
                  {formatMinutes(totalMinutes)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted mb-0.5">Servings</div>
                <div className="text-sm font-semibold text-espresso tabular-nums">
                  {targetServings}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="no-print flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCookingModeOpen(true)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors cursor-pointer"
              >
                <ChefHat className="w-4 h-4" />
                <span>Start Cooking Mode</span>
              </button>

              <button
                type="button"
                onClick={() => onMarkCooked(recipe)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-sage text-milk text-sm font-medium hover:opacity-92 transition-opacity cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>I made this today</span>
                {recipe.timesCooked > 0 && (
                  <span className="tabular-nums opacity-90">
                    · {recipe.timesCooked}×
                  </span>
                )}
              </button>

              {notebooks.length > 0 && (
                <select
                  aria-label="Assign shelf"
                  value={recipe.collectionId || ''}
                  onChange={(e) => onAssignNotebook(recipe, e.target.value)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso cursor-pointer"
                >
                  <option value="">No shelf selected</option>
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      Shelf: {nb.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Ingredients & Cooking Instructions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 p-6 sm:p-9 lg:p-11">
          {/* Left: Ingredients + Scaler + Kitchen Timer */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h2 className="font-display text-2xl font-semibold text-espresso">
                  Ingredients
                </h2>

                <div className="no-print inline-flex items-center bg-oat rounded-xl p-1 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setTargetServings((s) => Math.max(1, s - 1))}
                    aria-label="Decrease servings"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-espresso hover:bg-milk transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-xs font-semibold text-espresso tabular-nums whitespace-nowrap">
                    For {targetServings}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTargetServings((s) => Math.min(48, s + 1))}
                    aria-label="Increase servings"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-espresso hover:bg-milk transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick Scale Presets */}
              <div className="no-print flex items-center gap-1.5 mb-4 text-xs">
                <span className="text-muted mr-1">Quick scale</span>
                {[
                  { label: '½×', mult: 0.5 },
                  { label: '1×', mult: 1 },
                  { label: '2×', mult: 2 },
                ].map(({ label, mult }) => {
                  const nextVal = Math.max(1, Math.min(48, Math.round(recipe.servings * mult)));
                  const active = targetServings === nextVal;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setTargetServings(nextVal)}
                      className={`min-h-[30px] px-2.5 rounded-lg font-medium tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-espresso-btn text-milk'
                          : 'bg-oat text-umber hover:bg-beige hover:text-espresso'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Check Pantry Highlight Input */}
              <div className="no-print mb-4 p-3 rounded-xl bg-cream border border-walnut-line space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor="detail-pantry-check" className="font-medium text-espresso">
                    Check ingredients you already have
                  </label>
                  {hasPantryCheck && (
                    <span className="tabular-nums text-muted">
                      <span className="font-semibold text-sage">
                        {pantryAnalysis.matchedIngredientIndexes.length} have
                      </span>
                      {' · '}
                      <span className="font-semibold text-roast">
                        {pantryAnalysis.missingIngredientIndexes.length} missing
                      </span>
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="detail-pantry-check"
                    type="text"
                    value={pantryQuery}
                    onChange={(e) => setPantryQuery(e.target.value)}
                    placeholder="e.g. potatoes, tomatoes, onions..."
                    className="w-full min-h-[38px] pl-3 pr-8 rounded-lg bg-milk border border-walnut-line text-xs text-espresso placeholder:text-muted"
                  />
                  {pantryQuery && (
                    <button
                      type="button"
                      onClick={() => setPantryQuery('')}
                      aria-label="Clear pantry check"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-espresso cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <ul className="divide-y divide-walnut-line/70 border-y border-walnut-line/70 mb-5">
                {recipe.ingredients.map((ing, idx) => {
                  const checked = Boolean(checkedIngredients[idx]);
                  const amt = scaleAmount(ing.amount, factor);
                  const isHave = hasPantryCheck && matchedIdxSet.has(idx);
                  const isMissing = hasPantryCheck && missingIdxSet.has(idx);
                  return (
                    <li
                      key={idx}
                      className={
                        isHave
                          ? 'bg-sage-soft/45 -mx-2 px-2'
                          : isMissing
                            ? 'bg-roast-soft/45 -mx-2 px-2'
                            : ''
                      }
                    >
                      <button
                        type="button"
                        aria-pressed={checked}
                        onClick={() =>
                          setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="w-full min-h-[44px] py-2.5 flex items-start gap-3 text-left transition-opacity cursor-pointer group"
                      >
                        <span
                          className={`no-print mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                            checked
                              ? 'bg-sage border-sage text-milk'
                              : 'border-muted/50 bg-milk group-hover:border-espresso'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </span>
                        <span
                          className={`flex-1 min-w-0 text-[14.5px] leading-snug ${
                            checked ? 'line-through text-muted' : 'text-espresso'
                          }`}
                        >
                          {(amt || ing.unit) && (
                            <span className="font-semibold tabular-nums mr-1.5">
                              {[amt, ing.unit].filter(Boolean).join(' ')}
                            </span>
                          )}
                          <span>{ing.name}</span>
                        </span>
                        {isHave && (
                          <span className="no-print shrink-0 self-center text-[11px] font-medium text-sage">
                            Have
                          </span>
                        )}
                        {isMissing && !checked && (
                          <span className="no-print shrink-0 self-center text-[11px] font-medium text-roast">
                            Missing
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                disabled={addingGroceries}
                onClick={handleAddToGroceries}
                className="no-print w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                <ShoppingBasket className="w-4 h-4 text-roast" />
                <span>
                  {addingGroceries
                    ? 'Tucking into your list...'
                    : hasPantryCheck
                      ? pantryAnalysis.missingIngredientIndexes.filter((i) => !checkedIngredients[i]).length > 0
                        ? `Add ${pantryAnalysis.missingIngredientIndexes.filter((i) => !checkedIngredients[i]).length} missing to Market List`
                        : 'All ingredients ready'
                      : 'Put missing items on Market List'}
                </span>
              </button>

              {groceryFeedback && (
                <p
                  role={groceryIsError ? 'alert' : 'status'}
                  className={`no-print mt-2.5 text-xs font-medium text-center ${
                    groceryIsError ? 'text-[#8F2D24]' : 'text-sage'
                  }`}
                >
                  {groceryFeedback}
                </p>
              )}
            </div>

            {/* Built-in Counter Timer */}
            <div className="no-print p-5 rounded-2xl bg-cream border border-walnut-line space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-espresso">
                  <Timer className="w-4 h-4 text-roast" />
                  <span>Kitchen Timer</span>
                </div>
                {(timerSecondsLeft > 0 || timerFinished) && (
                  <span
                    className={`text-lg font-semibold tabular-nums ${
                      timerFinished
                        ? 'text-sage'
                        : timerRunning
                          ? 'text-roast'
                          : 'text-espresso'
                    }`}
                  >
                    {timerFinished ? 'Done!' : formatTimer(timerSecondsLeft)}
                  </span>
                )}
              </div>

              {timerSecondsLeft > 0 ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-espresso-btn text-milk text-xs font-medium cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {timerRunning ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSecondsLeft(0);
                      setTimerFinished(false);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-oat text-espresso text-xs font-medium hover:bg-beige cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {TIMER_PRESETS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => startTimerMinutes(m)}
                        className="min-h-[34px] px-3 rounded-lg bg-oat hover:bg-beige text-xs font-medium text-espresso tabular-nums transition-colors cursor-pointer"
                      >
                        {m} min
                      </button>
                    ))}
                  </div>
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = Number(customMinutes);
                      if (val > 0) {
                        startTimerMinutes(val);
                        setCustomMinutes('');
                      }
                    }}
                  >
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(e.target.value)}
                      placeholder="Custom minutes"
                      className="flex-1 min-h-[38px] px-3 rounded-lg bg-milk border border-walnut-line text-xs text-espresso placeholder:text-muted"
                    />
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 rounded-lg bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium cursor-pointer"
                    >
                      Start
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Estimated Nutritional Information */}
            {nutritionEstimate && (
              <section
                aria-labelledby="nutrition-estimate-heading"
                className="p-5 rounded-2xl bg-cream border border-walnut-line space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3
                    id="nutrition-estimate-heading"
                    className="text-sm font-semibold text-espresso"
                  >
                    Estimated Nutrition
                  </h3>
                  <span className="text-[11px] font-medium text-roast uppercase tracking-wide">
                    Estimate · per serving
                  </span>
                </div>

                <dl className="grid grid-cols-5 gap-2 text-center pt-1">
                  {[
                    { label: 'Calories', value: `${nutritionEstimate.calories}` },
                    { label: 'Protein', value: `${nutritionEstimate.proteinG}g` },
                    { label: 'Carbs', value: `${nutritionEstimate.carbsG}g` },
                    { label: 'Fat', value: `${nutritionEstimate.fatG}g` },
                    { label: 'Fiber', value: `${nutritionEstimate.fiberG}g` },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="py-2 px-1 rounded-xl bg-milk border border-walnut-line/70"
                    >
                      <dd className="text-sm font-semibold text-espresso tabular-nums">
                        {stat.value}
                      </dd>
                      <dt className="text-[11px] text-muted mt-0.5">{stat.label}</dt>
                    </div>
                  ))}
                </dl>

                <p className="text-[11px] text-muted leading-relaxed">
                  Estimated values — approximate calculations based on{' '}
                  {nutritionEstimate.matchedIngredients} of {nutritionEstimate.totalIngredients}{' '}
                  listed ingredients (not lab-tested).
                </p>
              </section>
            )}
          </div>

          {/* Right: Cooking Instructions + Notes */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-espresso">
                  Cooking Instructions
                </h2>
                <p className="no-print text-xs text-muted mt-0.5">
                  Tap any step as you finish it, or launch guided Cooking Mode.
                </p>
              </div>
              <div className="no-print flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCookingModeOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-oat hover:bg-beige text-espresso text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ChefHat className="w-3.5 h-3.5 text-roast" />
                  <span>Cooking Mode</span>
                </button>
                <span className="text-xs font-medium text-umber tabular-nums whitespace-nowrap">
                  {completedStepCount} of {recipe.steps.length} done
                </span>
              </div>
            </div>

            {/* Step Progress Bar */}
            <div className="no-print h-1.5 w-full bg-oat rounded-full overflow-hidden mb-5">
              <div
                className="h-full bg-sage rounded-full transition-[width] duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <ol className="space-y-3.5">
              {recipe.steps.map((step, idx) => {
                const done = Boolean(doneSteps[idx]);
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      aria-pressed={done}
                      onClick={() =>
                        setDoneSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className={`w-full flex items-start gap-4 p-4 rounded-2xl text-left border transition-colors cursor-pointer ${
                        done
                          ? 'bg-sage-soft/55 border-sage/25'
                          : 'bg-cream/55 border-transparent hover:border-walnut-line hover:bg-cream'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-7 h-7 shrink-0 rounded-full text-xs font-semibold flex items-center justify-center tabular-nums transition-colors ${
                          done ? 'bg-sage text-milk' : 'bg-oat text-espresso'
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : idx + 1}
                      </span>
                      <p
                        className={`text-[15.5px] leading-relaxed ${
                          done ? 'line-through text-muted' : 'text-espresso'
                        }`}
                      >
                        {step}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Editable Kitchen Notes */}
            <div className="mt-8 p-5 rounded-2xl bg-cream border border-walnut-line space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display-soft text-base font-medium text-roast">
                  Notes from the kitchen
                </div>
                {!editingNotes && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotesDraft(recipe.notes || '');
                      setNotesError(null);
                      setEditingNotes(true);
                    }}
                    className="no-print text-xs font-medium text-umber hover:text-espresso underline underline-offset-4 cursor-pointer"
                  >
                    {recipe.notes ? 'Edit notes' : 'Add a note'}
                  </button>
                )}
              </div>

              {editingNotes ? (
                <div className="no-print space-y-2.5">
                  <textarea
                    rows={4}
                    maxLength={1200}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Jot down spice tweaks, substitutions, or serving ideas..."
                    aria-label="Kitchen notes"
                    className="w-full p-3 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted leading-relaxed resize-y"
                  />
                  {notesError && (
                    <p role="alert" className="text-xs text-[#8F2D24] font-medium">
                      {notesError}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNotesDraft(recipe.notes || '');
                        setNotesError(null);
                        setEditingNotes(false);
                      }}
                      className="min-h-[36px] px-3.5 rounded-xl bg-oat hover:bg-beige text-espresso text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={handleSaveNotes}
                      className="min-h-[36px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      {savingNotes ? 'Saving...' : 'Save note'}
                    </button>
                  </div>
                </div>
              ) : recipe.notes ? (
                <p className="text-[14.5px] leading-relaxed text-umber whitespace-pre-wrap">
                  {recipe.notes}
                </p>
              ) : (
                <p className="text-sm text-muted italic">
                  No kitchen notes yet—add your own tweaks, spice levels, or serving ideas.
                </p>
              )}
            </div>

            {/* Ratings & Reviews */}
            {onAddReview && onUpdateReview && onDeleteReview && (
              <RecipeReviewsSection
                reviews={reviews}
                defaultAuthorName={defaultAuthorName}
                isCloudSynced={isCloudSynced}
                onAddReview={(input) => onAddReview(recipe, input)}
                onUpdateReview={onUpdateReview}
                onDeleteReview={onDeleteReview}
              />
            )}

            {/* Delete / Edit Footer */}
            <div className="no-print mt-auto pt-8">
              <div className="pt-6 border-t border-walnut-line flex flex-wrap items-center justify-between gap-3">
                {confirmDelete ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-umber">Remove this recipe from your box?</span>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleConfirmDelete}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#8F2D24] text-milk text-xs font-medium hover:opacity-90 cursor-pointer"
                    >
                      {deleting ? 'Removing...' : 'Yes, delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[38px] px-3 rounded-xl bg-oat text-espresso text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-medium text-muted hover:text-[#8F2D24] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete recipe
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onEdit(recipe)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-xs font-medium transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit this recipe
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {cookingModeOpen && (
        <CookingModeModal
          recipe={recipe}
          targetServings={targetServings}
          onClose={() => setCookingModeOpen(false)}
          onComplete={() => {
            setCookingModeOpen(false);
            onMarkCooked(recipe);
          }}
        />
      )}
    </article>
  );
}
