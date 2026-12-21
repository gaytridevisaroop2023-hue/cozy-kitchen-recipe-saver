import { Plus } from 'lucide-react';
import type { ActiveTab } from '../types/recipe';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onAddRecipe: () => void;
  groceryUncheckedCount: number;
  favoritesCount: number;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'recipes', label: 'Recipes' },
  { id: 'favorites', label: 'Favourites' },
  { id: 'notebooks', label: 'Shelves' },
  { id: 'planner', label: 'Meal Plan' },
  { id: 'groceries', label: 'Market List' },
];

export function Header({
  activeTab,
  onSelectTab,
  onAddRecipe,
  groceryUncheckedCount,
  favoritesCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-cream/95 backdrop-blur-md border-b border-walnut-line w-full">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8 min-w-0">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('recipes')}
          className="font-display text-base sm:text-xl font-semibold tracking-tight text-espresso hover:text-roast transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Cupboard &amp; Crumb
        </button>

        {/* Zone 2: Desktop Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-8 h-full text-sm font-medium min-w-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-espresso' : 'text-umber hover:text-espresso'
                }`}
              >
                <span>
                  {item.label}
                  {item.id === 'favorites' && favoritesCount > 0 && (
                    <span className="ml-1.5 text-xs text-muted tabular-nums">
                      {favoritesCount}
                    </span>
                  )}
                  {item.id === 'groceries' && groceryUncheckedCount > 0 && (
                    <span className="ml-1.5 text-xs text-roast tabular-nums">
                      {groceryUncheckedCount}
                    </span>
                  )}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-roast rounded-full transition-all"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <button
          type="button"
          onClick={onAddRecipe}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[38px] sm:min-h-[40px] rounded-xl bg-espresso-btn text-milk text-xs sm:text-sm font-medium hover:bg-espresso-hover active:scale-[0.98] transition-[background-color,transform] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={2} />
          <span>Add Recipe</span>
        </button>
      </div>

      {/* Responsive Mobile & Tablet Navigation Row (same text links & underline as desktop) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden border-t border-walnut-line/65 px-3 sm:px-6 flex items-center justify-between sm:justify-center gap-3 sm:gap-7 overflow-x-auto no-scrollbar h-11 text-[12px] sm:text-[13px] font-medium w-full"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`relative h-full inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive ? 'text-espresso' : 'text-umber hover:text-espresso'
              }`}
            >
              <span>
                {item.label}
                {item.id === 'favorites' && favoritesCount > 0 && (
                  <span className="ml-1 text-[11px] text-muted tabular-nums">
                    {favoritesCount}
                  </span>
                )}
                {item.id === 'groceries' && groceryUncheckedCount > 0 && (
                  <span className="ml-1 text-[11px] text-roast tabular-nums">
                    {groceryUncheckedCount}
                  </span>
                )}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-roast rounded-full"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
