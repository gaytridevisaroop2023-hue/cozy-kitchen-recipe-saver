import { Heart, Pencil } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { formatMinutes } from '../lib/scaling';
import { RecipePhoto } from './RecipePhoto';

interface RecipeCardProps {
  recipe: Recipe;
  notebookName?: string;
  matchedLabel?: string;
  onOpen: (recipe: Recipe) => void;
  onEdit: (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
}

function friendlyEffort(totalMinutes: number, difficulty: string): string {
  if (totalMinutes > 0 && totalMinutes <= 25) return 'Quick make';
  if (difficulty === 'Weekend') return 'Slow bake';
  return difficulty;
}

export function RecipeCard({
  recipe,
  notebookName,
  matchedLabel,
  onOpen,
  onEdit,
  onToggleFavorite,
}: RecipeCardProps) {
  const totalMinutes = (recipe.prepMinutes || 0) + (recipe.cookMinutes || 0);

  return (
    <article className="group flex flex-col h-full bg-milk border border-walnut-line/90 rounded-[22px] p-2.5 pb-4 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-caramel/45 hover:shadow-[0_16px_34px_-18px_rgba(42,30,22,0.24)] animate-fade-up">
      {/* Printed Cookbook Photo Frame */}
      <div className="relative rounded-[14px] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpen(recipe)}
          className="block w-full text-left cursor-pointer focus-visible:outline-offset-[-2px]"
          aria-label={`Open recipe: ${recipe.title}`}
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

        {/* Single Heart Toggle on Photo */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(recipe);
          }}
          aria-label={recipe.isFavorite ? 'Remove from favourites' : 'Save to favourites'}
          aria-pressed={recipe.isFavorite}
          className={`absolute top-2.5 right-2.5 min-h-[40px] min-w-[40px] sm:min-h-[38px] sm:min-w-[38px] rounded-full flex items-center justify-center backdrop-blur-md transition-[background-color,color,transform] active:scale-95 cursor-pointer ${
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

      {/* Card Body */}
      <button
        type="button"
        onClick={() => onOpen(recipe)}
        className="flex flex-col flex-1 px-2.5 pt-3.5 text-left cursor-pointer min-w-0"
      >
        <div className="flex items-center gap-1.5 text-xs text-muted mb-1.5 min-w-0 max-w-full overflow-hidden">
          <span className="truncate">{recipe.category}</span>
          <span aria-hidden="true" className="shrink-0">·</span>
          <span className="tabular-nums shrink-0">
            {totalMinutes > 0 ? `About ${formatMinutes(totalMinutes)}` : 'No bake'}
          </span>
          {notebookName && (
            <>
              <span aria-hidden="true" className="shrink-0">·</span>
              <span className="truncate">{notebookName}</span>
            </>
          )}
        </div>

        <h3 className="font-display text-[19px] font-semibold leading-snug text-espresso group-hover:text-roast transition-colors mb-1.5 line-clamp-2">
          {recipe.title}
        </h3>

        {recipe.subtitle && (
          <p className="text-[13.5px] leading-relaxed text-umber line-clamp-2 mb-3">
            {recipe.subtitle}
          </p>
        )}

        {matchedLabel && (
          <p className="text-xs font-medium text-sage mb-3 truncate">
            {matchedLabel}
          </p>
        )}
      </button>

      {/* Card Footer */}
      <div className="mt-auto mx-2.5 pt-3 border-t border-walnut-line/65 flex items-center justify-between gap-2 text-xs text-muted">
        <button
          type="button"
          onClick={() => onOpen(recipe)}
          className="text-left truncate tabular-nums hover:text-espresso transition-colors cursor-pointer"
        >
          Serves {recipe.servings} · {friendlyEffort(totalMinutes, recipe.difficulty)}
          {recipe.timesCooked > 0 && (
            <span className="ml-1.5 text-sage font-medium">
              · Made {recipe.timesCooked}×
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(recipe);
          }}
          aria-label={`Edit ${recipe.title}`}
          className="inline-flex items-center gap-1 text-umber hover:text-roast transition-colors shrink-0 cursor-pointer whitespace-nowrap py-0.5 px-1 -mr-1 rounded-md"
        >
          <Pencil className="w-3 h-3" strokeWidth={1.9} />
          <span>Edit</span>
        </button>
      </div>
    </article>
  );
}
