import { BookOpen, Heart, Plus, ShoppingBasket, UtensilsCrossed } from 'lucide-react';
import type { ActiveTab } from '../types/recipe';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onAddRecipe: () => void;
  groceryUncheckedCount: number;
  favoritesCount: number;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof UtensilsCrossed }[] = [
  { id: 'recipes', label: 'Recipes', icon: UtensilsCrossed },
  { id: 'favorites', label: 'Favourites', icon: Heart },
  { id: 'notebooks', label: 'Shelves', icon: BookOpen },
  { id: 'groceries', label: 'Market List', icon: ShoppingBasket },
];

export function Header({
  activeTab,
  onSelectTab,
  onAddRecipe,
  groceryUncheckedCount,
  favoritesCount,
}: HeaderProps) {
  return (
    <>
      {/* Top Bar: strictly 3 zones on desktop & tablet, compact 56px on mobile */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-cream/92 backdrop-blur-md border-b border-walnut-line">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('recipes')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-espresso hover:text-roast transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cupboard &amp; Crumb
          </button>

          {/* Zone 2: Desktop & Tablet Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
                      className="absolute left-0 right-0 -bottom-[18px] h-[2px] bg-roast rounded-full transition-all"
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
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[40px] rounded-xl bg-espresso-btn text-milk text-sm font-medium hover:bg-espresso-hover active:scale-[0.98] transition-[background-color,transform] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span>Add Recipe</span>
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone, 64px height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-milk/95 backdrop-blur-md border-t border-walnut-line grid grid-cols-4 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive ? 'text-roast' : 'text-muted hover:text-espresso'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className="w-[20px] h-[20px]"
                  fill={isActive && item.id === 'favorites' ? 'currentColor' : 'none'}
                  strokeWidth={isActive ? 2.1 : 1.7}
                />
                {item.id === 'groceries' && groceryUncheckedCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-roast text-milk text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {groceryUncheckedCount > 9 ? '9+' : groceryUncheckedCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium leading-none tracking-tight whitespace-nowrap">
                {item.id === 'groceries' ? 'Market' : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
