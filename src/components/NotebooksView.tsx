import { useState } from 'react';
import { BookOpen, Plus, Trash2, X } from 'lucide-react';
import { CARD_TONES, type CardTone, type Recipe, type RecipeCollection } from '../types/recipe';
import { BLUEPRINT_LIMITS } from '../lib/scaling';

interface NotebooksViewProps {
  notebooks: RecipeCollection[];
  recipes: Recipe[];
  isSignedIn: boolean;
  onCreateNotebook: (data: { name: string; description: string; tone: CardTone }) => Promise<void>;
  onDeleteNotebook: (notebook: RecipeCollection) => Promise<void>;
  onOpenNotebook: (collectionId: string) => void;
}

export function NotebooksView({
  notebooks,
  recipes,
  isSignedIn,
  onCreateNotebook,
  onDeleteNotebook,
  onOpenNotebook,
}: NotebooksViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tone, setTone] = useState<CardTone>('oat');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const handleCloseForm = () => {
    setShowForm(false);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give your shelf a name first.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onCreateNotebook({
        name: trimmed.slice(0, BLUEPRINT_LIMITS.collectionNameMax),
        description: description.trim().slice(0, BLUEPRINT_LIMITS.collectionDescMax),
        tone,
      });
      setName('');
      setDescription('');
      setTone('oat');
      setShowForm(false);
    } catch {
      setError('Could not create that shelf right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-walnut-line">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
            Your Kitchen Shelves
          </h1>
          <p className="text-sm sm:text-[15px] text-umber mt-1.5 max-w-xl">
            Group recipes the way you actually cook—Sunday bakes, cozy soups, quick Tuesday pasta, or family classics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Close' : 'New Shelf'}
        </button>
      </div>

      {listError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-[#F8E9E6] text-[#7A241C] text-xs sm:text-sm border border-[#EBCBC5]"
        >
          {listError}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          noValidate
          onKeyDown={(e) => {
            if (e.key === 'Escape') handleCloseForm();
          }}
          className="p-5 sm:p-6 rounded-2xl bg-milk border border-walnut-line space-y-4 max-w-xl"
        >
          {error && (
            <p role="alert" className="text-xs text-[#8F2D24] font-medium">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="nb-name" className="block text-xs font-semibold text-espresso mb-1.5">
              Shelf name *
            </label>
            <input
              id="nb-name"
              type="text"
              required
              autoFocus
              maxLength={BLUEPRINT_LIMITS.collectionNameMax}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., Sunday Mornings"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
            />
          </div>

          <div>
            <label htmlFor="nb-desc" className="block text-xs font-semibold text-espresso mb-1.5">
              Short note
            </label>
            <input
              id="nb-desc"
              type="text"
              maxLength={BLUEPRINT_LIMITS.collectionDescMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Slow bakes, coffee cakes, and brunch plates"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
            />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2" role="group" aria-label="Cover tone">
              <span className="text-xs text-muted mr-1">Cover tone</span>
              {CARD_TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-label={t.label}
                  aria-pressed={tone === t.id}
                  onClick={() => setTone(t.id)}
                  className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                    tone === t.id ? 'border-espresso scale-110 ring-2 ring-espresso/20' : 'border-walnut-line'
                  }`}
                  style={{ backgroundColor: t.swatch }}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-xl bg-espresso-btn text-milk text-sm font-medium hover:bg-espresso-hover cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create shelf'}
            </button>
          </div>
        </form>
      )}

      {notebooks.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl bg-milk border border-walnut-line text-center">
          <BookOpen className="w-7 h-7 text-muted mx-auto mb-3" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-semibold text-espresso mb-1.5">
            Your kitchen shelves are ready
          </h2>
          <p className="text-sm text-umber max-w-md mx-auto">
            Create your first shelf to group weeknight favourites, baking projects, or family dishes.
            {!isSignedIn && ' They stay saved in this browser right away.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {notebooks.map((nb) => {
            const count = recipes.filter((r) => r.collectionId === nb.id).length;
            const toneStyle = CARD_TONES.find((t) => t.id === nb.tone) ?? CARD_TONES[0];
            return (
              <div
                key={nb.id}
                className={`group rounded-2xl border ${toneStyle.border} ${toneStyle.bg} p-6 flex flex-col justify-between min-h-[168px] transition-transform duration-200 hover:-translate-y-0.5`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className={`text-xs font-medium opacity-75 tabular-nums ${toneStyle.text}`}>
                      {count} {count === 1 ? 'recipe' : 'recipes'}
                    </span>
                    {confirmDeleteId === nb.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === nb.id}
                          onClick={async () => {
                            setListError(null);
                            setDeletingId(nb.id);
                            try {
                              await onDeleteNotebook(nb);
                              setConfirmDeleteId(null);
                            } catch {
                              setListError('Could not delete that shelf right now. Please try again.');
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          className="min-h-[30px] px-2.5 rounded-lg bg-[#8F2D24] text-milk text-[11px] font-medium hover:opacity-90 cursor-pointer disabled:opacity-60"
                        >
                          {deletingId === nb.id ? 'Deleting...' : 'Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[30px] px-2 rounded-lg bg-milk/80 text-espresso text-[11px] font-medium hover:bg-milk cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(nb.id)}
                        aria-label={`Delete shelf ${nb.name}`}
                        className="min-h-[36px] min-w-[36px] -mr-2 -mt-2 flex items-center justify-center rounded-lg opacity-65 hover:opacity-100 hover:bg-milk/60 text-espresso transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenNotebook(nb.id)}
                    className="text-left w-full cursor-pointer"
                  >
                    <h3 className={`font-display text-2xl font-semibold leading-snug mb-1.5 ${toneStyle.text}`}>
                      {nb.name}
                    </h3>
                    {nb.description && (
                      <p className={`text-sm opacity-80 leading-relaxed line-clamp-2 ${toneStyle.text}`}>
                        {nb.description}
                      </p>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNotebook(nb.id)}
                  className={`mt-5 text-xs font-semibold underline underline-offset-4 self-start cursor-pointer ${toneStyle.text}`}
                >
                  Browse shelf
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
