import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Heart,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  ShoppingBasket,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { Recipe, RecipeCollection } from '../types/recipe';
import { formatIngredientLine, formatMinutes, scaleAmount } from '../lib/scaling';
import { RecipePhoto } from './RecipePhoto';

interface RecipeDetailModalProps {
  recipe: Recipe;
  notebooks: RecipeCollection[];
  canEdit: boolean;
  onClose: () => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (recipe: Recipe) => Promise<void>;
  onToggleFavorite: (recipe: Recipe) => void;
  onMarkCooked: (recipe: Recipe) => void;
  onAssignNotebook: (recipe: Recipe, collectionId: string) => void;
  onAddIngredientsToGroceries: (items: string[], recipeTitle: string) => Promise<void>;
  onSaveCopyToBox: (recipe: Recipe) => void;
}

const TIMER_PRESETS = [5, 10, 15, 25, 45];

export function RecipeDetailModal({
  recipe,
  notebooks,
  canEdit,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
  onMarkCooked,
  onAssignNotebook,
  onAddIngredientsToGroceries,
  onSaveCopyToBox,
}: RecipeDetailModalProps) {
  const [targetServings, setTargetServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [groceryFeedback, setGroceryFeedback] = useState<string | null>(null);
  const [addingGroceries, setAddingGroceries] = useState(false);

  // Built-in counter timer state
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');

  useEffect(() => {
    setTargetServings(recipe.servings);
    setCheckedIngredients({});
    setDoneSteps({});
    setConfirmDelete(false);
    setGroceryFeedback(null);
  }, [recipe.id, recipe.servings]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const factor = recipe.servings > 0 ? targetServings / recipe.servings : 1;
  const totalMinutes = (recipe.prepMinutes || 0) + (recipe.cookMinutes || 0);

  const toggleIngredient = (idx: number) => {
    setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleStep = (idx: number) => {
    setDoneSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const startTimerMinutes = (minutes: number) => {
    const clamped = Math.min(240, Math.max(1, Math.round(minutes)));
    setTimerSecondsLeft(clamped * 60);
    setTimerRunning(true);
  };

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleAddToGroceries = async () => {
    const unchecked = recipe.ingredients
      .filter((_, idx) => !checkedIngredients[idx])
      .map((ing) => formatIngredientLine(ing, factor))
      .filter(Boolean);

    if (unchecked.length === 0) {
      setGroceryFeedback('Every ingredient is already checked off.');
      return;
    }

    setAddingGroceries(true);
    try {
      await onAddIngredientsToGroceries(unchecked, recipe.title);
      setGroceryFeedback(
        `Added ${unchecked.length} ${unchecked.length === 1 ? 'item' : 'items'} to your grocery list.`
      );
    } finally {
      setAddingGroceries(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(recipe);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-espresso/55 backdrop-blur-sm md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-detail-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[94vh] md:max-h-[90vh] bg-milk rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-walnut-line"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Mobile Sheet Handle + Sticky Action Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 h-14 bg-milk/95 backdrop-blur border-b border-walnut-line">
          <div className="flex items-center gap-2 text-xs text-muted min-w-0 truncate">
            <span>{recipe.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatMinutes(totalMinutes)}</span>
            {recipe.source && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline truncate">{recipe.source}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(recipe)}
              aria-label={recipe.isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                recipe.isFavorite
                  ? 'bg-roast-soft text-roast'
                  : 'text-umber hover:bg-oat hover:text-espresso'
              }`}
            >
              <Heart className="w-4 h-4" fill={recipe.isFavorite ? 'currentColor' : 'none'} />
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={() => onEdit(recipe)}
                aria-label="Edit recipe"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-umber hover:bg-oat hover:text-espresso transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close recipe"
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-umber hover:bg-oat hover:text-espresso transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Editorial Spread */}
        <div className="overflow-y-auto flex-1">
          {/* Hero Split on Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-walnut-line">
            <div className="lg:col-span-6">
              <RecipePhoto
                title={recipe.title}
                category={recipe.category}
                photoKey={recipe.photoKey}
                photoUrl={recipe.photoUrl}
                cardTone={recipe.cardTone}
                aspectClassName="aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[340px]"
                priority
              />
            </div>

            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center bg-cream/65">
              <div className="font-display-soft text-sm text-roast mb-2">
                {recipe.category} · {recipe.difficulty}
                {recipe.source ? ` · ${recipe.source}` : ''}
              </div>

              <h2
                id="recipe-detail-title"
                className="font-display text-2xl sm:text-3xl font-semibold text-espresso leading-tight text-balance mb-3"
              >
                {recipe.title}
              </h2>

              {recipe.subtitle && (
                <p className="text-[15px] leading-relaxed text-umber mb-6">
                  {recipe.subtitle}
                </p>
              )}

              {/* Unboxed Timing Metadata Row */}
              <div className="grid grid-cols-3 gap-4 py-4 border-y border-walnut-line text-left mb-5">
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
                  <div className="text-xs text-muted mb-0.5">Yield</div>
                  <div className="text-sm font-semibold text-espresso tabular-nums">
                    {targetServings} {targetServings === 1 ? 'serving' : 'servings'}
                  </div>
                </div>
              </div>

              {/* Action Strip */}
              <div className="flex flex-wrap items-center gap-2.5">
                {recipe.isStarter && !canEdit ? (
                  <button
                    type="button"
                    onClick={() => onSaveCopyToBox(recipe)}
                    className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-espresso-btn text-milk text-sm font-medium hover:bg-espresso-hover transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Save to my recipes
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onMarkCooked(recipe)}
                    className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-sage text-milk text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    I made this today
                    {recipe.timesCooked > 0 && (
                      <span className="tabular-nums opacity-90">
                        · {recipe.timesCooked} {recipe.timesCooked === 1 ? 'time' : 'times'}
                      </span>
                    )}
                  </button>
                )}

                {canEdit && notebooks.length > 0 && (
                  <select
                    aria-label="Assign notebook"
                    value={recipe.collectionId || ''}
                    onChange={(e) => onAssignNotebook(recipe, e.target.value)}
                    className="min-h-[42px] px-3 rounded-xl bg-milk border border-walnut-line text-sm text-espresso cursor-pointer"
                  >
                    <option value="">No notebook</option>
                    {notebooks.map((nb) => (
                      <option key={nb.id} value={nb.id}>
                        {nb.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          {/* Body: Ingredients & Method */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-6 sm:p-8">
            {/* Ingredients Column */}
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="font-display text-xl font-semibold text-espresso">Ingredients</h3>

                {/* Serving Scaler */}
                <div className="inline-flex items-center bg-oat rounded-xl p-1 gap-1">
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

              {factor !== 1 && (
                <div className="mb-3 flex items-center justify-between text-xs text-roast">
                  <span>Scaled from {recipe.servings} servings</span>
                  <button
                    type="button"
                    onClick={() => setTargetServings(recipe.servings)}
                    className="underline hover:opacity-80 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              )}

              <ul className="divide-y divide-walnut-line/70 border-y border-walnut-line/70 mb-5">
                {recipe.ingredients.map((ing, idx) => {
                  const checked = Boolean(checkedIngredients[idx]);
                  const amt = scaleAmount(ing.amount, factor);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => toggleIngredient(idx)}
                        className="w-full min-h-[44px] py-2.5 flex items-start gap-3 text-left transition-opacity cursor-pointer group"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                            checked
                              ? 'bg-sage border-sage text-milk'
                              : 'border-muted/50 bg-milk group-hover:border-espresso'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </span>
                        <span
                          className={`text-[14.5px] leading-snug ${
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
                      </button>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                disabled={addingGroceries}
                onClick={handleAddToGroceries}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-oat hover:bg-walnut-line/70 text-espresso text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                <ShoppingBasket className="w-4 h-4 text-roast" />
                <span>
                  {addingGroceries ? 'Tucking into your list...' : 'Put missing items on grocery list'}
                </span>
              </button>

              {groceryFeedback && (
                <p className="mt-2.5 text-xs text-sage font-medium text-center">
                  {groceryFeedback}
                </p>
              )}

              {/* Built-in Counter Timer */}
              <div className="mt-7 pt-6 border-t border-walnut-line">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-espresso">
                    <Timer className="w-4 h-4 text-roast" />
                    <span>Kitchen Timer</span>
                  </div>
                  {timerSecondsLeft > 0 && (
                    <span
                      className={`text-lg font-semibold tabular-nums ${
                        timerRunning ? 'text-roast' : 'text-espresso'
                      }`}
                    >
                      {formatTimer(timerSecondsLeft)}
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
                      }}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-oat text-espresso text-xs font-medium hover:bg-walnut-line/70 cursor-pointer"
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
                          className="min-h-[36px] px-3 rounded-lg bg-oat hover:bg-walnut-line/80 text-xs font-medium text-espresso tabular-nums transition-colors cursor-pointer"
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
                        placeholder="Custom min"
                        className="flex-1 min-h-[38px] px-3 rounded-lg bg-cream border border-walnut-line text-xs text-espresso placeholder:text-muted"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] px-3.5 rounded-lg bg-espresso-btn text-milk text-xs font-medium cursor-pointer"
                      >
                        Start
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            {/* Method Column */}
            <div className="lg:col-span-7">
              <h3 className="font-display text-xl font-semibold text-espresso mb-1">How to make it</h3>
              <p className="text-xs text-muted mb-4">Tap any step as you go to keep your place.</p>

              <ol className="space-y-4">
                {recipe.steps.map((step, idx) => {
                  const done = Boolean(doneSteps[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => toggleStep(idx)}
                        className={`w-full flex items-start gap-4 p-3.5 rounded-2xl text-left transition-colors cursor-pointer ${
                          done ? 'bg-sage-soft/55' : 'hover:bg-cream'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-7 h-7 shrink-0 rounded-full text-xs font-semibold flex items-center justify-center tabular-nums transition-colors ${
                            done
                              ? 'bg-sage text-milk'
                              : 'bg-oat text-espresso'
                          }`}
                        >
                          {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : idx + 1}
                        </span>
                        <p
                          className={`text-[15px] leading-relaxed ${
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

              {recipe.notes && (
                <div className="mt-8 p-5 rounded-2xl bg-cream border border-walnut-line">
                  <div className="font-display-soft text-base font-medium text-roast mb-1.5">
                    Notes from the kitchen
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-umber whitespace-pre-wrap">
                    {recipe.notes}
                  </p>
                </div>
              )}

              {/* Subtle Delete Zone (Only for saved user recipes) */}
              {canEdit && (
                <div className="mt-8 pt-6 border-t border-walnut-line flex flex-wrap items-center justify-between gap-3">
                  {confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-umber">Remove this recipe permanently?</span>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleConfirmDelete}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#8F2D24] text-milk text-xs font-medium hover:opacity-90 cursor-pointer"
                      >
                        {deleting ? 'Removing...' : 'Delete'}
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
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-oat hover:bg-walnut-line/80 text-espresso text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit recipe
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
