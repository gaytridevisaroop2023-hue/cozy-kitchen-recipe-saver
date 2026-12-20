import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  Copy,
  Minus,
  Plus,
  Printer,
  ShoppingBasket,
} from 'lucide-react';
import { formatDifficultyLabel, type SharedRecipe } from '../types/recipe';
import { formatIngredientLine, formatMinutes, scaleAmount } from '../lib/scaling';
import { copyToClipboard } from '../lib/share';
import { RecipePhoto } from './RecipePhoto';

interface SharedRecipeViewProps {
  recipe: SharedRecipe;
  shareUrl: string;
  onBack: () => void;
  onSaveCopy: (recipe: SharedRecipe) => Promise<void>;
  onAddIngredientsToGroceries: (
    items: string[],
    recipeTitle: string
  ) => Promise<{ addedCount: number; mergedCount: number }>;
}

export function SharedRecipeView({
  recipe,
  shareUrl,
  onBack,
  onSaveCopy,
  onAddIngredientsToGroceries,
}: SharedRecipeViewProps) {
  const [targetServings, setTargetServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [savingCopy, setSavingCopy] = useState(false);
  const [savedCopy, setSavedCopy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [groceryFeedback, setGroceryFeedback] = useState<string | null>(null);
  const [groceryIsError, setGroceryIsError] = useState(false);
  const [addingGroceries, setAddingGroceries] = useState(false);

  useEffect(() => {
    setTargetServings(recipe.servings);
    setCheckedIngredients({});
    setDoneSteps({});
    setSavedCopy(false);
    setSaveError(null);
    setGroceryFeedback(null);
    setGroceryIsError(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [recipe.shareId, recipe.title, recipe.servings]);

  const factor = recipe.servings > 0 ? targetServings / recipe.servings : 1;
  const totalMinutes = (recipe.prepMinutes || 0) + (recipe.cookMinutes || 0);
  const completedStepCount = Object.values(doneSteps).filter(Boolean).length;
  const progressPct =
    recipe.steps.length > 0 ? Math.round((completedStepCount / recipe.steps.length) * 100) : 0;

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleSaveCopy = async () => {
    setSaveError(null);
    setSavingCopy(true);
    try {
      await onSaveCopy(recipe);
      setSavedCopy(true);
    } catch {
      setSaveError('Could not save a copy right now. Please try again.');
    } finally {
      setSavingCopy(false);
    }
  };

  const handleAddToGroceries = async () => {
    const unchecked = recipe.ingredients
      .filter((_, idx) => !checkedIngredients[idx])
      .map((ing) => formatIngredientLine(ing, factor))
      .filter(Boolean);

    if (unchecked.length === 0) {
      setGroceryIsError(false);
      setGroceryFeedback('Every ingredient is already checked off.');
      return;
    }

    setGroceryIsError(false);
    setAddingGroceries(true);
    try {
      const { addedCount, mergedCount } = await onAddIngredientsToGroceries(unchecked, recipe.title);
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

  return (
    <article className="animate-fade-up space-y-6 print-reset">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-walnut-line">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[42px] px-3.5 -ml-2 rounded-xl text-sm font-medium text-umber hover:text-espresso hover:bg-oat/70 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Cupboard &amp; Crumb</span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-milk border border-walnut-line text-espresso hover:bg-oat text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-sage" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy link'}</span>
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
            disabled={savingCopy || savedCopy}
            onClick={handleSaveCopy}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-70"
          >
            {savedCopy ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
            <span>{savedCopy ? 'Saved' : savingCopy ? 'Saving...' : 'Save copy'}</span>
          </button>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="no-print px-4 py-2.5 rounded-xl bg-[#F8E9E6] text-[#7A241C] text-xs border border-[#EBCBC5]"
        >
          {saveError}
        </div>
      )}

      {/* Main Editorial Spread */}
      <div className="bg-milk border border-walnut-line rounded-3xl overflow-hidden shadow-[0_14px_38px_-24px_rgba(42,30,22,0.2)] print-reset">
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
            <div className="font-display-soft text-sm text-roast mb-2">
              {recipe.authorName ? `Shared by ${recipe.authorName} · ` : 'Shared recipe · '}
              {recipe.category} · {formatDifficultyLabel(recipe.difficulty)}
              {recipe.source ? ` · ${recipe.source}` : ''}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso leading-[1.14] text-balance mb-3.5">
              {recipe.title}
            </h1>

            {recipe.subtitle && (
              <p className="text-[15.5px] leading-relaxed text-umber mb-7 max-w-lg">
                {recipe.subtitle}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-walnut-line">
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
          </div>
        </div>

        {/* Ingredients & Instructions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 p-6 sm:p-9 lg:p-11">
          <div className="lg:col-span-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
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

            <div className="no-print flex items-center gap-1.5 text-xs">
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

            <ul className="divide-y divide-walnut-line/70 border-y border-walnut-line/70">
              {recipe.ingredients.map((ing, idx) => {
                const checked = Boolean(checkedIngredients[idx]);
                const amt = scaleAmount(ing.amount, factor);
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      aria-pressed={checked}
                      onClick={() =>
                        setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="w-full min-h-[44px] py-2.5 flex items-start gap-3 text-left cursor-pointer group"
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
              className="no-print w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              <ShoppingBasket className="w-4 h-4 text-roast" />
              <span>
                {addingGroceries ? 'Tucking into your list...' : 'Put missing items on market list'}
              </span>
            </button>

            {groceryFeedback && (
              <p
                role={groceryIsError ? 'alert' : 'status'}
                className={`no-print text-xs font-medium text-center ${
                  groceryIsError ? 'text-[#8F2D24]' : 'text-sage'
                }`}
              >
                {groceryFeedback}
              </p>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <div className="flex items-end justify-between gap-4 mb-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-espresso">
                  Cooking Instructions
                </h2>
                <p className="no-print text-xs text-muted mt-0.5">
                  Tap any step as you finish it to track your progress.
                </p>
              </div>
              <span className="no-print text-xs font-medium text-umber tabular-nums whitespace-nowrap">
                {completedStepCount} of {recipe.steps.length} done
              </span>
            </div>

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
          </div>
        </div>
      </div>
    </article>
  );
}
