import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, Plus, RefreshCw, Search, ShoppingBasket, Trash2, X } from 'lucide-react';
import {
  MEAL_SLOTS,
  WEEK_DAYS,
  type MealPlan,
  type MealSlot,
  type Recipe,
  type WeekDay,
} from '../types/recipe';
import { formatMinutes } from '../lib/scaling';
import { RecipePhoto } from './RecipePhoto';

interface MealPlannerViewProps {
  recipes: Recipe[];
  mealPlan: MealPlan;
  isCloudSynced?: boolean;
  onAssignSlot: (day: WeekDay, slot: MealSlot, recipeId: string) => void;
  onRemoveSlot: (day: WeekDay, slot: MealSlot) => void;
  onClearWeek: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onSendWeekToGroceries: (plannedRecipes: Recipe[]) => Promise<{ addedCount: number; mergedCount: number }>;
}

export function MealPlannerView({
  recipes,
  mealPlan,
  isCloudSynced = false,
  onAssignSlot,
  onRemoveSlot,
  onClearWeek,
  onOpenRecipe,
  onSendWeekToGroceries,
}: MealPlannerViewProps) {
  const [pickingSlot, setPickingSlot] = useState<{ day: WeekDay; slot: MealSlot } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [sendingGroceries, setSendingGroceries] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!pickingSlot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickingSlot(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pickingSlot]);

  const recipeById = useMemo(() => {
    const map: Record<string, Recipe> = {};
    recipes.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [recipes]);

  const plannedEntries = useMemo(() => {
    const list: Recipe[] = [];
    WEEK_DAYS.forEach((day) => {
      MEAL_SLOTS.forEach((slot) => {
        const rid = mealPlan[`${day}:${slot.id}`];
        if (rid && recipeById[rid]) {
          list.push(recipeById[rid]);
        }
      });
    });
    return list;
  }, [mealPlan, recipeById]);

  const filteredPickerRecipes = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [recipes, pickerSearch]);

  const handleSendWeek = async () => {
    if (plannedEntries.length === 0) return;
    setSendingGroceries(true);
    setFeedback(null);
    try {
      const { addedCount, mergedCount } = await onSendWeekToGroceries(plannedEntries);
      if (addedCount === 0 && mergedCount === 0) {
        setFeedback('All planned ingredients are already on your market list.');
      } else {
        const parts: string[] = [];
        if (addedCount > 0) parts.push(`added ${addedCount} new ${addedCount === 1 ? 'item' : 'items'}`);
        if (mergedCount > 0) parts.push(`merged ${mergedCount} ${mergedCount === 1 ? 'duplicate' : 'duplicates'}`);
        setFeedback(`Updated your market list: ${parts.join(' and ')}.`);
      }
    } catch {
      setFeedback('Could not update your market list right now. Please try again.');
    } finally {
      setSendingGroceries(false);
    }
  };

  return (
    <section className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-walnut-line">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
            Weekly Meal Plan
          </h1>
          <p className="text-sm sm:text-[15px] text-umber mt-1.5 tabular-nums">
            {plannedEntries.length === 0
              ? 'Sketch out your breakfasts, lunches, and dinners for the week.'
              : `${plannedEntries.length} ${plannedEntries.length === 1 ? 'meal' : 'meals'} planned across the week`}
          </p>
          <p className="text-[11.5px] text-muted mt-1">
            {isCloudSynced ? 'Synced across your signed-in devices' : 'Saved in this browser — sign in to sync across devices'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {plannedEntries.length > 0 && (
            <>
              <button
                type="button"
                disabled={sendingGroceries}
                onClick={handleSendWeek}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <ShoppingBasket className="w-4 h-4" />
                {sendingGroceries ? 'Sending...' : 'Send week to Market List'}
              </button>

              {confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearWeek();
                      setConfirmClear(false);
                      setFeedback('Weekly meal plan cleared.');
                    }}
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#8F2D24] text-milk text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    Clear all
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[42px] px-3 rounded-xl bg-oat text-espresso text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-oat hover:bg-beige text-umber hover:text-espresso text-xs font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear week
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-sage-soft/80 border border-sage/20 text-sage text-xs sm:text-[13px] font-medium"
        >
          {feedback}
        </div>
      )}

      {/* 7-Day Warm Editorial Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {WEEK_DAYS.map((day) => {
          const dayCount = MEAL_SLOTS.filter((s) => {
            const rid = mealPlan[`${day}:${s.id}`];
            return Boolean(rid && recipeById[rid]);
          }).length;

          return (
            <div
              key={day}
              className="rounded-2xl bg-milk border border-walnut-line p-3.5 flex flex-col gap-3"
            >
              <div className="flex items-baseline justify-between pb-2 border-b border-walnut-line/70">
                <h2 className="font-display text-lg font-semibold text-espresso">
                  {day}
                </h2>
                <span className="text-[11px] text-muted tabular-nums">
                  {dayCount === 0 ? 'Open' : `${dayCount}/3 planned`}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {MEAL_SLOTS.map((slot) => {
                  const key = `${day}:${slot.id}`;
                  const recipeId = mealPlan[key];
                  const recipe = recipeId ? recipeById[recipeId] : undefined;

                  return (
                    <div key={slot.id} className="space-y-1">
                      <div className="text-[11px] font-medium text-muted">
                        {slot.label}
                      </div>

                      {recipe ? (
                        <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-cream border border-walnut-line/80 hover:border-caramel/50 transition-colors">
                          <button
                            type="button"
                            onClick={() => onOpenRecipe(recipe)}
                            className="flex-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                          >
                            <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                              <RecipePhoto
                                title={recipe.title}
                                category={recipe.category}
                                photoKey={recipe.photoKey}
                                photoUrl={recipe.photoUrl}
                                cardTone={recipe.cardTone}
                                aspectClassName="aspect-square"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-espresso truncate">
                                {recipe.title}
                              </div>
                              <div className="text-[11px] text-muted tabular-nums">
                                {formatMinutes((recipe.prepMinutes || 0) + (recipe.cookMinutes || 0))}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setPickingSlot({ day, slot: slot.id });
                                setPickerSearch('');
                              }}
                              aria-label={`Change ${day} ${slot.label} recipe`}
                              title="Change recipe"
                              className="min-h-[36px] min-w-[36px] xl:min-h-[30px] xl:min-w-[28px] flex items-center justify-center rounded-lg text-muted hover:text-espresso hover:bg-oat/60 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveSlot(day, slot.id)}
                              aria-label={`Remove ${recipe.title} from ${day} ${slot.label}`}
                              title="Remove"
                              className="min-h-[36px] min-w-[36px] xl:min-h-[30px] xl:min-w-[28px] flex items-center justify-center rounded-lg text-muted hover:text-[#8F2D24] hover:bg-oat/60 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPickingSlot({ day, slot: slot.id });
                            setPickerSearch('');
                          }}
                          className="w-full min-h-[42px] px-3 rounded-xl border border-dashed border-walnut-line hover:border-caramel/70 hover:bg-cream/60 text-xs text-muted hover:text-espresso flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span>Choose recipe</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty Tip */}
      {recipes.length === 0 && (
        <div className="py-10 px-6 rounded-2xl bg-milk border border-walnut-line text-center">
          <CalendarDays className="w-6 h-6 text-muted mx-auto mb-2" strokeWidth={1.6} />
          <p className="text-sm text-umber">
            Add recipes to your recipe box first, then drop them onto your weekly plan.
          </p>
        </div>
      )}

      {/* Recipe Picker Modal */}
      {pickingSlot &&
        createPortal(
          <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/55 backdrop-blur-sm sm:p-6 animate-soft-fade"
          role="dialog"
          aria-modal="true"
          aria-labelledby="meal-picker-title"
          onClick={() => setPickingSlot(null)}
        >
          <div
            className="w-full max-w-lg bg-milk rounded-t-3xl sm:rounded-3xl border border-walnut-line shadow-[0_24px_60px_-24px_rgba(42,30,22,0.34)] overflow-hidden max-h-[85vh] flex flex-col animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-6 py-4 flex items-center justify-between gap-4 border-b border-walnut-line bg-cream/60">
              <div>
                <div className="font-display-soft text-xs text-roast">
                  {pickingSlot.day} · {MEAL_SLOTS.find((s) => s.id === pickingSlot.slot)?.label}
                </div>
                <h2 id="meal-picker-title" className="font-display text-xl font-semibold text-espresso">
                  Pick a dish
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPickingSlot(null)}
                aria-label="Close recipe picker"
                className="min-h-[38px] min-w-[38px] -mr-2 rounded-xl flex items-center justify-center text-umber hover:bg-oat cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-walnut-line/70">
              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search your recipes..."
                  aria-label="Search recipes for meal plan"
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {filteredPickerRecipes.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted">
                  No matching recipes found.
                </div>
              ) : (
                filteredPickerRecipes.map((recipe) => (
                  <button
                    key={recipe.id}
                    type="button"
                    onClick={() => {
                      onAssignSlot(pickingSlot.day, pickingSlot.slot, recipe.id);
                      setPickingSlot(null);
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-cream text-left transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                      <RecipePhoto
                        title={recipe.title}
                        category={recipe.category}
                        photoKey={recipe.photoKey}
                        photoUrl={recipe.photoUrl}
                        cardTone={recipe.cardTone}
                        aspectClassName="aspect-square"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-espresso truncate">
                        {recipe.title}
                      </div>
                      <div className="text-xs text-muted tabular-nums">
                        {recipe.category} · {formatMinutes((recipe.prepMinutes || 0) + (recipe.cookMinutes || 0))} · Serves {recipe.servings}
                      </div>
                    </div>
                    <Plus className="w-4 h-4 text-roast shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
          </div>,
          document.body
        )}
    </section>
  );
}
