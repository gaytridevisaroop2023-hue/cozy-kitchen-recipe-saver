import { useState } from 'react';
import { Check, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import type { GroceryItem } from '../types/recipe';
import { BLUEPRINT_LIMITS } from '../lib/scaling';

interface GroceriesViewProps {
  items: GroceryItem[];
  onAddItem: (label: string) => Promise<void>;
  onToggleItem: (item: GroceryItem) => Promise<void>;
  onDeleteItem: (item: GroceryItem) => Promise<void>;
  onClearChecked: () => Promise<void>;
}

export function GroceriesView({
  items,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onClearChecked,
}: GroceriesViewProps) {
  const [newItem, setNewItem] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const remaining = items.filter((i) => !i.checked);
  const completed = items.filter((i) => i.checked);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItem.trim().slice(0, BLUEPRINT_LIMITS.groceryLabelMax);
    if (!trimmed) return;
    setAddError(null);
    setAdding(true);
    try {
      await onAddItem(trimmed);
      setNewItem('');
    } catch {
      setAddError('Could not add that item right now. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <section className="max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-walnut-line">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
            Market List
          </h1>
          <p className="text-sm sm:text-[15px] text-umber mt-1.5 tabular-nums">
            {remaining.length === 0
              ? 'Nothing left to grab right now.'
              : `${remaining.length} ${remaining.length === 1 ? 'thing' : 'things'} to pick up`}
            {completed.length > 0 && ` · ${completed.length} in your basket`}
          </p>
        </div>

        {completed.length > 0 && (
          <button
            type="button"
            onClick={onClearChecked}
            className="min-h-[42px] px-4 rounded-xl bg-oat hover:bg-walnut-line/80 text-espresso text-xs font-medium whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            Clear checked items
          </button>
        )}
      </div>

      {/* Add Quick Item */}
      <div className="space-y-2">
        <form onSubmit={handleSubmit} className="flex gap-2.5">
          <input
            type="text"
            maxLength={BLUEPRINT_LIMITS.groceryLabelMax}
            value={newItem}
            onChange={(e) => {
              setNewItem(e.target.value);
              if (addError) setAddError(null);
            }}
            placeholder="Add an ingredient, e.g., salted butter or lemons"
            aria-label="Add a market list item"
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={adding || !newItem.trim()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-5 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </form>
        {addError && (
          <p role="alert" className="text-xs text-[#8F2D24] font-medium px-1">
            {addError}
          </p>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl bg-milk border border-walnut-line text-center">
          <ShoppingBasket className="w-7 h-7 text-muted mx-auto mb-3" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-semibold text-espresso mb-1.5">
            Your pantry looks well stocked
          </h2>
          <p className="text-sm text-umber max-w-md mx-auto">
            Open any recipe and send missing ingredients straight here, or jot down a quick note above before heading out.
          </p>
        </div>
      ) : (
        <div className="bg-milk border border-walnut-line rounded-2xl overflow-hidden divide-y divide-walnut-line/70">
          {remaining.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-4 sm:px-5 min-h-[56px] hover:bg-cream/50 transition-colors"
            >
              <button
                type="button"
                aria-pressed={false}
                onClick={() => onToggleItem(item)}
                className="flex-1 flex items-center gap-3.5 py-3 text-left cursor-pointer min-w-0"
              >
                <span className="w-5 h-5 shrink-0 rounded-md border border-muted/50 bg-milk flex items-center justify-center" />
                <div className="min-w-0">
                  <div className="text-[15px] text-espresso leading-snug break-words">{item.label}</div>
                  {item.recipeTitle && (
                    <div className="text-xs text-muted truncate">{item.recipeTitle}</div>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(item)}
                aria-label={`Remove ${item.label}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-muted hover:text-[#8F2D24] cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {completed.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-4 sm:px-5 min-h-[52px] bg-cream/40"
            >
              <button
                type="button"
                aria-pressed={true}
                onClick={() => onToggleItem(item)}
                className="flex-1 flex items-center gap-3.5 py-2.5 text-left cursor-pointer min-w-0"
              >
                <span className="w-5 h-5 shrink-0 rounded-md bg-sage border border-sage text-milk flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </span>
                <div className="min-w-0">
                  <div className="text-[14.5px] text-muted line-through leading-snug break-words">{item.label}</div>
                  {item.recipeTitle && (
                    <div className="text-xs text-muted/70 truncate">{item.recipeTitle}</div>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(item)}
                aria-label={`Remove ${item.label}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-muted hover:text-[#8F2D24] cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
