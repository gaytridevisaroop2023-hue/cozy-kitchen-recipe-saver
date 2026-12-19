import { Clock, Flame, Heart, UtensilsCrossed } from 'lucide-react';
import {
  CATEGORY_COLORS,
  RECIPE_CATEGORIES,
  type Recipe,
  type RecipeCategory,
} from '../types/recipe';
import { formatMinutes } from '../lib/scaling';

interface DashboardStatsProps {
  recipes: Recipe[];
  selectedCategory: RecipeCategory | 'All';
  onSelectCategory: (cat: RecipeCategory | 'All') => void;
  onOpenFavorites: () => void;
}

export function DashboardStats({
  recipes,
  selectedCategory,
  onSelectCategory,
  onOpenFavorites,
}: DashboardStatsProps) {
  const totalRecipes = recipes.length;
  const totalFavorites = recipes.filter((r) => r.isFavorite).length;
  const totalCooked = recipes.reduce((sum, r) => sum + (r.timesCooked || 0), 0);
  const avgMinutes =
    totalRecipes > 0
      ? Math.round(
          recipes.reduce((sum, r) => sum + (r.prepMinutes || 0) + (r.cookMinutes || 0), 0) /
            totalRecipes
        )
      : 0;

  const categoryCounts = RECIPE_CATEGORIES.map((cat) => ({
    category: cat,
    count: recipes.filter((r) => r.category === cat).length,
    color: CATEGORY_COLORS[cat],
  }));

  const activeCategoryCount = categoryCounts.filter((c) => c.count > 0).length;

  return (
    <section
      aria-label="Recipe box overview"
      className="space-y-4 animate-fade-up"
    >
      {/* 4-Column Dashboard KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={() => onSelectCategory('All')}
          className="text-left p-4 sm:p-5 rounded-2xl bg-milk border border-walnut-line hover:border-caramel/50 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-16px_rgba(42,30,22,0.22)] transition-[transform,box-shadow,border-color] duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-muted mb-2">
            <span>Total recipes</span>
            <UtensilsCrossed className="w-3.5 h-3.5 text-caramel" strokeWidth={1.9} />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-espresso tabular-nums leading-none mb-1.5">
            {totalRecipes}
          </div>
          <div className="text-xs text-umber tabular-nums">
            Across {activeCategoryCount} {activeCategoryCount === 1 ? 'category' : 'categories'}
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenFavorites}
          className="text-left p-4 sm:p-5 rounded-2xl bg-milk border border-walnut-line hover:border-caramel/50 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-16px_rgba(42,30,22,0.22)] transition-[transform,box-shadow,border-color] duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-muted mb-2">
            <span>Favourites</span>
            <Heart className="w-3.5 h-3.5 text-roast" strokeWidth={1.9} />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-espresso tabular-nums leading-none mb-1.5">
            {totalFavorites}
          </div>
          <div className="text-xs text-umber">
            {totalFavorites === 0 ? 'Tap hearts to save' : 'View starred dishes'}
          </div>
        </button>

        <div className="p-4 sm:p-5 rounded-2xl bg-milk border border-walnut-line">
          <div className="flex items-center justify-between text-xs text-muted mb-2">
            <span>Average time</span>
            <Clock className="w-3.5 h-3.5 text-sage" strokeWidth={1.9} />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-espresso tabular-nums leading-none mb-1.5">
            {totalRecipes > 0 ? formatMinutes(avgMinutes) : '—'}
          </div>
          <div className="text-xs text-umber">
            Prep &amp; cook combined
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-milk border border-walnut-line">
          <div className="flex items-center justify-between text-xs text-muted mb-2">
            <span>Times cooked</span>
            <Flame className="w-3.5 h-3.5 text-caramel" strokeWidth={1.9} />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-espresso tabular-nums leading-none mb-1.5">
            {totalCooked}
          </div>
          <div className="text-xs text-umber">
            {totalCooked === 0 ? 'Log your first meal' : 'Home-cooked meals logged'}
          </div>
        </div>
      </div>

      {/* Category Distribution Bar (Interactive Filter) */}
      {totalRecipes > 0 && (
        <div className="p-4 sm:px-5 rounded-2xl bg-milk border border-walnut-line flex flex-col md:flex-row md:items-center gap-4">
          <div className="text-xs font-medium text-umber whitespace-nowrap shrink-0">
            By meal
          </div>

          <div className="flex-1 flex h-2.5 rounded-full overflow-hidden bg-oat gap-[2px]">
            {categoryCounts.map(({ category, count, color }) => {
              if (count === 0) return null;
              const pct = (count / totalRecipes) * 100;
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  title={`${category}: ${count} ${count === 1 ? 'recipe' : 'recipes'}`}
                  aria-label={`Filter by ${category} (${count})`}
                  onClick={() => onSelectCategory(isSelected ? 'All' : category)}
                  style={{ width: `${pct}%`, backgroundColor: color }}
                  className={`h-full transition-opacity duration-200 cursor-pointer ${
                    selectedCategory !== 'All' && !isSelected ? 'opacity-30' : 'opacity-100 hover:opacity-85'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            {categoryCounts.map(({ category, count, color }) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onSelectCategory(isSelected ? 'All' : category)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-espresso font-semibold underline underline-offset-4 decoration-roast'
                      : 'text-umber hover:text-espresso'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span>{category}</span>
                  <span className="text-muted tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
