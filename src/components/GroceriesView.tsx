import { useState } from 'react';
import { Check, Layers, Pencil, Plus, ShoppingBasket, Trash2, X } from 'lucide-react';
import type { GroceryItem } from '../types/recipe';
import { BLUEPRINT_LIMITS } from '../lib/scaling';
import {
  GROCERY_UNITS,
  STARTER_GROCERY_ITEMS,
  formatGroceryLabel,
  parseGroceryLabel,
} from '../lib/grocery';

interface GroceriesViewProps {
  items: GroceryItem[];
  duplicateCount?: number;
  onAddItem: (
    label: string,
    recipeTitle?: string
  ) => Promise<{ addedCount: number; mergedCount: number } | void>;
  onUpdateItem: (item: GroceryItem, nextLabel: string) => Promise<void>;
  onToggleItem: (item: GroceryItem) => Promise<void>;
  onDeleteItem: (item: GroceryItem) => Promise<void>;
  onClearChecked: () => Promise<void>;
  onCombineDuplicates?: () => Promise<{ mergedCount: number }>;
  onLoadStarterStaples: () => Promise<void>;
}

export function GroceriesView({
  items,
  duplicateCount = 0,
  onAddItem,
  onUpdateItem,
  onToggleItem,
  onDeleteItem,
  onClearChecked,
  onCombineDuplicates,
  onLoadStarterStaples,
}: GroceriesViewProps) {
  const [newQty, setNewQty] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [loadingStaples, setLoadingStaples] = useState(false);
  const [combining, setCombining] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [listStatus, setListStatus] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editName, setEditName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const remaining = items.filter((i) => !i.checked);
  const completed = items.filter((i) => i.checked);

  const existingNamesLower = new Set(
    items.map((i) => parseGroceryLabel(i.label).name.trim().toLowerCase())
  );
  const quickStaples = STARTER_GROCERY_ITEMS.filter(
    (s) => !existingNamesLower.has(s.name.toLowerCase())
  ).slice(0, 6);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setAddError('Enter an ingredient name first.');
      return;
    }
    const label = formatGroceryLabel(newQty, newUnit, newName);
    if (!label) return;
    setAddError(null);
    setListStatus(null);
    setAdding(true);
    try {
      const result = await onAddItem(label);
      setNewQty('');
      setNewUnit('');
      setNewName('');
      if (result && result.mergedCount > 0) {
        setListStatus('Combined with a matching item already on your list.');
      } else if (result && result.addedCount === 0 && result.mergedCount === 0) {
        setListStatus('That exact item is already on your list.');
      } else {
        setListStatus(`Added "${label}" to your list.`);
      }
    } catch {
      setAddError('Could not add that item right now. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleQuickAddStaple = async (qty: string, unit: string, name: string) => {
    setAddError(null);
    setListStatus(null);
    try {
      const result = await onAddItem(formatGroceryLabel(qty, unit, name), 'Kitchen staple');
      if (result && result.mergedCount > 0) {
        setListStatus(`Combined ${name} with a matching item on your list.`);
      }
    } catch {
      setAddError('Could not add that staple right now.');
    }
  };

  const handleCombineDuplicates = async () => {
    if (!onCombineDuplicates || combining) return;
    setAddError(null);
    setListStatus(null);
    setCombining(true);
    try {
      const { mergedCount } = await onCombineDuplicates();
      if (mergedCount > 0) {
        setListStatus(
          `Combined ${mergedCount} duplicate ${mergedCount === 1 ? 'entry' : 'entries'} into matching items.`
        );
      } else {
        setListStatus('No duplicate items found to combine.');
      }
    } catch {
      setAddError('Could not combine duplicate items right now.');
    } finally {
      setCombining(false);
    }
  };

  const startEditing = (item: GroceryItem) => {
    const parsed = parseGroceryLabel(item.label);
    setEditingId(item.id);
    setEditQty(parsed.quantity);
    setEditUnit(parsed.unit);
    setEditName(parsed.name);
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditQty('');
    setEditUnit('');
    setEditName('');
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, item: GroceryItem) => {
    e.preventDefault();
    if (!editName.trim()) {
      setEditError('Ingredient name cannot be empty.');
      return;
    }
    const nextLabel = formatGroceryLabel(editQty, editUnit, editName);
    if (nextLabel === item.label) {
      cancelEditing();
      return;
    }
    setSavingEdit(true);
    setEditError(null);
    try {
      await onUpdateItem(item, nextLabel);
      cancelEditing();
    } catch {
      setEditError('Could not save changes right now. Please try again.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLoadAllStaples = async () => {
    setLoadingStaples(true);
    setAddError(null);
    try {
      await onLoadStarterStaples();
    } catch {
      setAddError('Could not add kitchen staples right now.');
    } finally {
      setLoadingStaples(false);
    }
  };

  const renderRow = (item: GroceryItem, isChecked: boolean) => {
    const isEditing = editingId === item.id;

    if (isEditing) {
      return (
        <form
          key={item.id}
          onSubmit={(e) => handleSaveEdit(e, item)}
          className="px-4 sm:px-5 py-3.5 bg-cream/70 space-y-2.5"
        >
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input
              type="text"
              value={editQty}
              onChange={(e) => setEditQty(e.target.value)}
              placeholder="Qty"
              aria-label="Edit quantity"
              maxLength={16}
              className="w-20 min-h-[40px] px-3 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted tabular-nums"
            />
            <select
              value={editUnit}
              onChange={(e) => setEditUnit(e.target.value)}
              aria-label="Edit unit"
              className="w-24 min-h-[40px] px-2.5 rounded-xl bg-milk border border-walnut-line text-sm text-espresso cursor-pointer"
            >
              {GROCERY_UNITS.map((u) => (
                <option key={u.value || 'none'} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              autoFocus
              value={editName}
              onChange={(e) => {
                setEditName(e.target.value);
                if (editError) setEditError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') cancelEditing();
              }}
              placeholder="Ingredient name"
              aria-label="Edit ingredient name"
              maxLength={BLUEPRINT_LIMITS.groceryLabelMax}
              className="flex-1 min-w-[160px] min-h-[40px] px-3 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-[#8F2D24] font-medium min-h-[16px]">
              {editError && <span role="alert">{editError}</span>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={cancelEditing}
                className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg bg-oat hover:bg-beige text-espresso text-xs font-medium cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit || !editName.trim()}
                className="inline-flex items-center gap-1 min-h-[34px] px-3.5 rounded-lg bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingEdit ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      );
    }

    return (
      <div
        key={item.id}
        className={`flex items-center gap-2 px-4 sm:px-5 transition-colors ${
          isChecked ? 'min-h-[52px] bg-cream/40' : 'min-h-[56px] hover:bg-cream/50'
        }`}
      >
        <button
          type="button"
          aria-pressed={isChecked}
          onClick={() => onToggleItem(item)}
          className="flex-1 flex items-center gap-3.5 py-2.5 text-left cursor-pointer min-w-0"
        >
          <span
            className={`w-5 h-5 shrink-0 rounded-md flex items-center justify-center border transition-colors ${
              isChecked
                ? 'bg-sage border-sage text-milk'
                : 'border-muted/50 bg-milk'
            }`}
          >
            {isChecked && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
          </span>
          <div className="min-w-0">
            <div
              className={`leading-snug break-words ${
                isChecked
                  ? 'text-[14.5px] text-muted line-through'
                  : 'text-[15px] text-espresso'
              }`}
            >
              {item.label}
            </div>
            {item.recipeTitle && (
              <div
                className={`text-xs truncate ${
                  isChecked ? 'text-muted/70' : 'text-muted'
                }`}
              >
                {item.recipeTitle}
              </div>
            )}
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => startEditing(item)}
            aria-label={`Edit ${item.label}`}
            className="min-h-[40px] min-w-[38px] flex items-center justify-center rounded-lg text-muted hover:text-espresso hover:bg-oat/70 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteItem(item)}
            aria-label={`Remove ${item.label}`}
            className="min-h-[40px] min-w-[38px] flex items-center justify-center rounded-lg text-muted hover:text-[#8F2D24] hover:bg-[#F8E9E6]/60 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <section className="max-w-3xl space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-walnut-line">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
            Market List
          </h1>
          <p className="text-sm sm:text-[15px] text-umber mt-1.5 tabular-nums">
            {remaining.length === 0
              ? 'Nothing left to grab right now.'
              : `${remaining.length} ${remaining.length === 1 ? 'item' : 'items'} to pick up`}
            {completed.length > 0 && ` · ${completed.length} purchased`}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {duplicateCount > 0 && onCombineDuplicates && (
            <button
              type="button"
              disabled={combining}
              onClick={handleCombineDuplicates}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-sage-soft border border-sage/25 text-sage hover:opacity-90 text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <Layers className="w-3.5 h-3.5" />
              {combining
                ? 'Combining...'
                : `Combine duplicates (${duplicateCount})`}
            </button>
          )}
          {quickStaples.length > 0 && items.length === 0 && (
            <button
              type="button"
              disabled={loadingStaples}
              onClick={handleLoadAllStaples}
              className="min-h-[42px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {loadingStaples ? 'Adding...' : 'Add kitchen essentials'}
            </button>
          )}
          {completed.length > 0 && (
            <button
              type="button"
              onClick={onClearChecked}
              className="min-h-[42px] px-4 rounded-xl bg-oat hover:bg-walnut-line/80 text-espresso text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              Clear purchased
            </button>
          )}
        </div>
      </div>

      {/* Add Item Form with Quantity, Unit & Name */}
      <div className="space-y-2.5">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            maxLength={16}
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            placeholder="Qty (e.g., 1)"
            aria-label="Quantity"
            className="sm:col-span-2 min-h-[46px] px-3.5 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted tabular-nums"
          />
          <select
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            aria-label="Measurement unit"
            className="sm:col-span-2 min-h-[46px] px-3 rounded-xl bg-milk border border-walnut-line text-sm text-espresso cursor-pointer"
          >
            {GROCERY_UNITS.map((u) => (
              <option key={u.value || 'none'} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            maxLength={BLUEPRINT_LIMITS.groceryLabelMax}
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              if (addError) setAddError(null);
            }}
            placeholder="Ingredient, e.g., potatoes, onions, tomatoes..."
            aria-label="Add a market list item"
            className="sm:col-span-6 min-h-[46px] px-4 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={adding || !newName.trim()}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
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
        {listStatus && !addError && (
          <p role="status" aria-live="polite" className="text-xs text-sage font-medium px-1">
            {listStatus}
          </p>
        )}

        {/* Quick-Add Missing Kitchen Staples */}
        {items.length > 0 && quickStaples.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-muted">Quick add:</span>
            {quickStaples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleQuickAddStaple(s.quantity, s.unit, s.name)}
                className="text-umber hover:text-roast underline decoration-walnut-line underline-offset-4 hover:decoration-roast transition-colors cursor-pointer capitalize"
              >
                + {s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl bg-milk border border-walnut-line text-center space-y-4">
          <ShoppingBasket className="w-7 h-7 text-muted mx-auto" strokeWidth={1.6} />
          <div>
            <h2 className="font-display text-xl font-semibold text-espresso mb-1.5">
              Your pantry looks well stocked
            </h2>
            <p className="text-sm text-umber max-w-md mx-auto">
              Open any recipe and send its ingredients straight here, add items manually above with quantity and unit, or load everyday cooking staples.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingStaples}
            onClick={handleLoadAllStaples}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-xs sm:text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4 text-roast" />
            {loadingStaples ? 'Adding...' : 'Add 12 everyday staples'}
          </button>
        </div>
      ) : (
        <div className="bg-milk border border-walnut-line rounded-2xl overflow-hidden divide-y divide-walnut-line/70">
          {remaining.map((item) => renderRow(item, false))}
          {completed.map((item) => renderRow(item, true))}
        </div>
      )}
    </section>
  );
}
