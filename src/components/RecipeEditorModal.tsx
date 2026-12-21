import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Link2, Loader2, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  CARD_TONES,
  RECIPE_CATEGORIES,
  RECIPE_DIFFICULTIES,
  formatDifficultyLabel,
  type CardTone,
  type Ingredient,
  type Recipe,
  type RecipeCategory,
  type RecipeCollection,
  type RecipeDifficulty,
  type RecipeDraft,
} from '../types/recipe';
import { CAFE_PHOTOS } from '../data/starterRecipes';
import { BLUEPRINT_LIMITS, isSafePhotoUrl, sanitizeRecipeDraft } from '../lib/scaling';
import {
  compressImageFile,
  isFirebaseStorageUrl,
  isUploadedPhotoKey,
  saveUploadedPhoto,
  uploadRecipeImageToCloud,
} from '../lib/imageStore';
import { validateImportUrl, type ImportedRecipeData } from '../lib/recipeImport';
import { RecipePhoto } from './RecipePhoto';

interface RecipeEditorModalProps {
  initialRecipe?: Recipe | null;
  notebooks: RecipeCollection[];
  cloudUploadUid?: string | null;
  onClose: () => void;
  onSave: (draft: RecipeDraft, existingId?: string) => Promise<void>;
}

const EMPTY_INGREDIENT: Ingredient = { amount: '', unit: '', name: '' };

function parsePastedIngredients(text: string): Ingredient[] {
  return text
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.ingredientsMax)
    .map((line) => {
      const m = line.match(
        /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛])\s*(cups?|cup|tbsp|tsp|oz|lbs?|lb|g|kg|ml|l|pinch|cloves?|slices?|sprigs?|leaves)?\s+(.+)$/i
      );
      if (m) {
        return {
          amount: m[1].trim(),
          unit: (m[2] || '').trim(),
          name: m[3].trim(),
        };
      }
      return { amount: '', unit: '', name: line };
    });
}

export function RecipeEditorModal({
  initialRecipe,
  notebooks,
  cloudUploadUid = null,
  onClose,
  onSave,
}: RecipeEditorModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorScrollRef = useRef<HTMLDivElement>(null);

  const [title, setTitle] = useState(initialRecipe?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialRecipe?.subtitle ?? '');
  const [category, setCategory] = useState<RecipeCategory>(initialRecipe?.category ?? 'Dinner');
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>(initialRecipe?.difficulty ?? 'Easy');
  const [prepMinutes, setPrepMinutes] = useState(String(initialRecipe?.prepMinutes ?? 15));
  const [cookMinutes, setCookMinutes] = useState(String(initialRecipe?.cookMinutes ?? 25));
  const [servings, setServings] = useState(String(initialRecipe?.servings ?? 4));
  const [source, setSource] = useState(initialRecipe?.source ?? '');
  const [collectionId, setCollectionId] = useState(initialRecipe?.collectionId ?? '');
  const [photoKey, setPhotoKey] = useState(initialRecipe?.photoKey ?? 'aloo_sabzi');
  const [photoUrl, setPhotoUrl] = useState(initialRecipe?.photoUrl ?? '');
  const [cardTone, setCardTone] = useState<CardTone>(initialRecipe?.cardTone ?? 'oat');
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    initialRecipe?.ingredients?.length ? initialRecipe.ingredients : [{ ...EMPTY_INGREDIENT }]
  );
  const [steps, setSteps] = useState<string[]>(
    initialRecipe?.steps?.length ? initialRecipe.steps : ['']
  );
  const [notes, setNotes] = useState(initialRecipe?.notes ?? '');
  const [isFavorite, setIsFavorite] = useState(initialRecipe?.isFavorite ?? false);

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const handleImageFile = async (file: File | undefined | null) => {
    if (!file) return;
    setUploadError(null);
    setUploadNotice(null);
    setUploadingPhoto(true);
    try {
      const compressedDataUrl = await compressImageFile(file);
      if (cloudUploadUid) {
        try {
          const downloadUrl = await uploadRecipeImageToCloud(cloudUploadUid, compressedDataUrl);
          setPhotoUrl(downloadUrl);
          setPhotoKey('none');
          setUploadNotice('Photo uploaded to cloud — syncs across your signed-in devices.');
          return;
        } catch {
          // Fall back cleanly to IndexedDB if Storage isn't enabled or rules aren't deployed yet
          const uploadedKey = await saveUploadedPhoto(compressedDataUrl);
          setPhotoKey(uploadedKey);
          setPhotoUrl('');
          setUploadNotice(
            'Saved locally in this browser — enable Firebase Storage rules to sync uploaded photos across devices.'
          );
          return;
        }
      }
      const uploadedKey = await saveUploadedPhoto(compressedDataUrl);
      setPhotoKey(uploadedKey);
      setPhotoUrl('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload that image.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const updateIngredient = (idx: number, field: keyof Ingredient, value: string) => {
    setIngredients((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  const handleImportFromUrl = async () => {
    setImportError(null);
    setImportStatus(null);
    setError(null);

    const validation = validateImportUrl(importUrl);
    if (!validation.valid) {
      setImportError(validation.error);
      return;
    }

    setImporting(true);
    try {
      const response = await fetch('/api/import-recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: validation.url.toString() }),
      });

      let payload: { recipe?: ImportedRecipeData; error?: string } = {};
      try {
        payload = (await response.json()) as { recipe?: ImportedRecipeData; error?: string };
      } catch {
        payload = {};
      }

      if (!response.ok || !payload.recipe) {
        setImportError(
          payload.error || 'Could not import a recipe from that link. Please try another URL or enter it manually.'
        );
        return;
      }

      const imported = payload.recipe;
      if (imported.title) setTitle(imported.title);
      if (imported.subtitle) setSubtitle(imported.subtitle);
      if (imported.category) setCategory(imported.category);
      if (imported.prepMinutes >= 0) setPrepMinutes(String(imported.prepMinutes));
      if (imported.cookMinutes >= 0) setCookMinutes(String(imported.cookMinutes));
      if (imported.servings >= 1) setServings(String(imported.servings));
      if (imported.source) setSource(imported.source);
      if (imported.notes) setNotes(imported.notes);
      if (imported.photoUrl && isSafePhotoUrl(imported.photoUrl)) {
        setPhotoUrl(imported.photoUrl);
        setPhotoKey('none');
      }
      if (imported.ingredients.length > 0) {
        setIngredients(imported.ingredients);
      }
      if (imported.steps.length > 0) {
        setSteps(imported.steps);
      }

      if (imported.isPartial) {
        setImportStatus(
          'Imported basic details from that page. Please review and fill in any missing ingredients or steps before saving.'
        );
      } else {
        setImportStatus(
          `Imported "${imported.title}" (${imported.ingredients.length} ingredients, ${imported.steps.length} steps). Review everything before saving.`
        );
      }
      setImportUrl('');
    } catch {
      setImportError(
        'Could not reach the importer right now. Check your connection or enter the recipe manually.'
      );
    } finally {
      setImporting(false);
    }
  };

  const moveStep = (idx: number, delta: -1 | 1) => {
    setSteps((prev) => {
      const nextIndex = idx + delta;
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIndex, 0, item);
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const draft: RecipeDraft = {
      title,
      subtitle,
      category,
      prepMinutes: Number(prepMinutes) || 0,
      cookMinutes: Number(cookMinutes) || 0,
      servings: Number(servings) || 1,
      difficulty,
      photoKey,
      photoUrl,
      cardTone,
      ingredients,
      steps,
      notes,
      source,
      collectionId,
      isFavorite,
    };

    const result = sanitizeRecipeDraft(draft);
    if (!result.valid || !result.data) {
      setError(result.error || 'Please check the highlighted fields.');
      editorScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    try {
      await onSave(result.data, initialRecipe?.id);
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.toLowerCase().includes('quota')) {
        setError('Daily storage limit reached. Please try again tomorrow.');
      } else if (message.toLowerCase().includes('permission')) {
        setError('Could not save to cloud right now. Please sign in and verify your email.');
      } else if (message.toLowerCase().includes('network') || message.toLowerCase().includes('offline')) {
        setError('You appear to be offline. Check your connection and try again.');
      } else {
        setError('Could not save this recipe right now. Please try again.');
      }
      editorScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-espresso/55 backdrop-blur-sm md:p-6 animate-soft-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-editor-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-3xl max-h-[94vh] md:max-h-[90vh] bg-milk rounded-t-3xl md:rounded-3xl border border-walnut-line shadow-[0_24px_60px_-24px_rgba(42,30,22,0.34)] flex flex-col overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-5 sm:px-7 h-14 flex items-center justify-between border-b border-walnut-line bg-milk">
          <h2 id="recipe-editor-title" className="font-display text-lg font-semibold text-espresso">
            {initialRecipe ? 'Edit recipe' : 'Add a new recipe'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-umber hover:bg-oat cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Fields */}
        <div ref={editorScrollRef} className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {error && (
            <div
              role="alert"
              aria-live="assertive"
              className="p-3.5 rounded-xl bg-[#F8E9E6] text-[#7A241C] text-sm border border-[#EBCBC5]"
            >
              {error}
            </div>
          )}

          {!initialRecipe && (
            <div className="p-4 rounded-2xl bg-cream border border-walnut-line space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-espresso">
                <Link2 className="w-3.5 h-3.5 text-roast" />
                <label htmlFor="rc-import-url">Import from a recipe URL</label>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="rc-import-url"
                  type="url"
                  value={importUrl}
                  onChange={(e) => {
                    setImportUrl(e.target.value);
                    if (importError) setImportError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleImportFromUrl();
                    }
                  }}
                  placeholder="https://example.com/recipes/chicken-biryani"
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 rounded-xl bg-milk border border-walnut-line text-sm text-espresso placeholder:text-muted"
                />
                <button
                  type="button"
                  disabled={importing || !importUrl.trim()}
                  onClick={() => void handleImportFromUrl()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55"
                >
                  {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {importing ? 'Importing...' : 'Import recipe'}
                </button>
              </div>
              <p className="text-[11px] text-muted">
                Paste any public recipe web link to fill in the title, ingredients, steps, and times automatically.
              </p>
              {importError && (
                <p role="alert" className="text-xs font-medium text-[#8F2D24]">
                  {importError}
                </p>
              )}
              {importStatus && (
                <p role="status" className="text-xs font-medium text-sage">
                  {importStatus}
                </p>
              )}
            </div>
          )}

          {/* Basics */}
          <div className="space-y-4">
            <div>
              <label htmlFor="rc-title" className="block text-xs font-semibold text-espresso mb-1.5">
                Recipe title *
              </label>
              <input
                id="rc-title"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Brown Butter Banana Bread"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
              />
            </div>

            <div>
              <label htmlFor="rc-subtitle" className="block text-xs font-semibold text-espresso mb-1.5">
                Short description
              </label>
              <input
                id="rc-subtitle"
                type="text"
                maxLength={BLUEPRINT_LIMITS.subtitleMax}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="One warm line describing the dish"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="rc-category" className="block text-xs font-semibold text-espresso mb-1.5">
                  Category
                </label>
                <select
                  id="rc-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso"
                >
                  {RECIPE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rc-diff" className="block text-xs font-semibold text-espresso mb-1.5">
                  Effort
                </label>
                <select
                  id="rc-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as RecipeDifficulty)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso"
                >
                  {RECIPE_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {formatDifficultyLabel(d)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rc-prep" className="block text-xs font-semibold text-espresso mb-1.5">
                  Prep (min)
                </label>
                <input
                  id="rc-prep"
                  type="number"
                  min={0}
                  max={BLUEPRINT_LIMITS.prepMax}
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="rc-cook" className="block text-xs font-semibold text-espresso mb-1.5">
                  Cook (min)
                </label>
                <input
                  id="rc-cook"
                  type="number"
                  min={0}
                  max={BLUEPRINT_LIMITS.cookMax}
                  value={cookMinutes}
                  onChange={(e) => setCookMinutes(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="rc-servings" className="block text-xs font-semibold text-espresso mb-1.5">
                  Servings
                </label>
                <input
                  id="rc-servings"
                  type="number"
                  min={1}
                  max={BLUEPRINT_LIMITS.servingsMax}
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="rc-notebook" className="block text-xs font-semibold text-espresso mb-1.5">
                  Kitchen shelf
                </label>
                <select
                  id="rc-notebook"
                  value={collectionId}
                  onChange={(e) => setCollectionId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso"
                >
                  <option value="">None</option>
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      {nb.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rc-source" className="block text-xs font-semibold text-espresso mb-1.5">
                  Source or memory
                </label>
                <input
                  id="rc-source"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.sourceMax}
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g., Grandma's card"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                />
              </div>
            </div>
          </div>

          {/* Photo Upload + Curated Cafe Photos */}
          <div className="pt-5 border-t border-walnut-line space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-espresso">Cover photo</h3>
              <label className="inline-flex items-center gap-2 text-xs text-umber cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.checked)}
                  className="rounded border-walnut-line accent-roast"
                />
                Save as favourite
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-5 space-y-2">
                <div className="rounded-2xl overflow-hidden border border-walnut-line">
                  <RecipePhoto
                    title={title || 'Your Recipe'}
                    category={category}
                    photoKey={photoKey}
                    photoUrl={photoUrl}
                    cardTone={cardTone}
                    aspectClassName="aspect-[4/3]"
                  />
                </div>
                {(isUploadedPhotoKey(photoKey) || isFirebaseStorageUrl(photoUrl)) && (
                  <div className="flex items-center justify-center gap-2 text-[11px]">
                    <span className="text-sage font-medium">
                      {isFirebaseStorageUrl(photoUrl) ? 'Synced via cloud storage' : 'Saved in this browser'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoKey('none');
                        setPhotoUrl('');
                        setUploadNotice(null);
                      }}
                      className="text-muted hover:text-[#8F2D24] underline underline-offset-2 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 space-y-3">
                {/* Drag & Drop / Browse Upload Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    handleImageFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-4 text-center transition-colors ${
                    dragActive
                      ? 'border-roast bg-roast-soft/60'
                      : 'border-walnut-line bg-cream/70 hover:border-caramel/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleImageFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <Upload className="w-5 h-5 text-roast mx-auto mb-1.5" strokeWidth={1.8} />
                  <p className="text-xs text-umber mb-2">
                    {uploadingPhoto
                      ? 'Optimizing your photo...'
                      : 'Drop your own dish photo here, or'}
                  </p>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[34px] px-3.5 rounded-lg bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    Upload photo
                  </button>
                  {uploadNotice && (
                    <p role="status" className="text-xs text-sage mt-2 leading-relaxed">{uploadNotice}</p>
                  )}
                  {uploadError && (
                    <p role="alert" className="text-xs text-[#8F2D24] mt-2">{uploadError}</p>
                  )}
                </div>

                {/* Preset Cafe Photos */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-muted">Or pick a dish photo</div>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2" role="group" aria-label="Preset recipe photos">
                    {CAFE_PHOTOS.map((photo) => {
                      const selected = !photoUrl && photoKey === photo.key;
                      return (
                        <button
                          key={photo.key}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            setPhotoKey(photo.key);
                            setPhotoUrl('');
                          }}
                          title={photo.label}
                          className={`aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                            selected
                              ? 'border-roast ring-2 ring-roast/25'
                              : 'border-transparent hover:border-walnut-line'
                          }`}
                        >
                          <img
                            src={photo.src}
                            alt={photo.label}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      aria-pressed={!photoUrl && photoKey === 'none'}
                      aria-label="Use text card without photo"
                      onClick={() => {
                        setPhotoKey('none');
                        setPhotoUrl('');
                      }}
                      title="Text card"
                      className={`aspect-square rounded-lg border-2 text-[10px] font-medium flex items-center justify-center transition-all cursor-pointer ${
                        CARD_TONES.find((t) => t.id === cardTone)?.bg ?? 'bg-oat'
                      } text-espresso ${
                        !photoUrl && photoKey === 'none'
                          ? 'border-roast ring-2 ring-roast/25'
                          : 'border-walnut-line'
                      }`}
                    >
                      Text
                    </button>
                  </div>
                </div>

                {/* Card Tone Swatches */}
                <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Card tone">
                  <span className="text-xs text-muted mr-1">Card tone</span>
                  {CARD_TONES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-label={t.label}
                      aria-pressed={cardTone === t.id}
                      title={t.label}
                      onClick={() => setCardTone(t.id)}
                      className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                        cardTone === t.id
                          ? 'border-espresso scale-110 ring-2 ring-espresso/20'
                          : 'border-walnut-line'
                      }`}
                      style={{ backgroundColor: t.swatch }}
                    />
                  ))}
                </div>

                <input
                  type="url"
                  aria-label="External HTTPS photo link"
                  maxLength={BLUEPRINT_LIMITS.photoUrlMax}
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="Or paste an https:// photo link"
                  className="w-full min-h-[38px] px-3 rounded-xl bg-cream border border-walnut-line text-xs text-espresso placeholder:text-muted"
                />
              </div>
            </div>
          </div>

          {/* Ingredients */}
          <div className="pt-5 border-t border-walnut-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-espresso">
                Ingredients *
              </h3>
              <button
                type="button"
                onClick={() => setShowPasteBox((s) => !s)}
                className="text-xs font-medium text-roast hover:underline cursor-pointer"
              >
                {showPasteBox ? 'Hide quick paste' : 'Paste a list'}
              </button>
            </div>

            {showPasteBox && (
              <div className="p-3.5 rounded-xl bg-cream border border-walnut-line space-y-2.5">
                <textarea
                  rows={4}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={'2 cups bread flour\n1 tsp sea salt\n3/4 cup warm water'}
                  className="w-full p-2.5 rounded-lg bg-milk border border-walnut-line text-xs text-espresso placeholder:text-muted"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const parsed = parsePastedIngredients(pasteText);
                      if (parsed.length > 0) {
                        setIngredients(parsed);
                        setPasteText('');
                        setShowPasteBox(false);
                      }
                    }}
                    className="min-h-[34px] px-3.5 rounded-lg bg-espresso-btn text-milk text-xs font-medium cursor-pointer"
                  >
                    Fill ingredients
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={ing.amount}
                    maxLength={BLUEPRINT_LIMITS.ingredientAmountMax}
                    onChange={(e) => updateIngredient(idx, 'amount', e.target.value)}
                    placeholder="Qty"
                    aria-label={`Ingredient ${idx + 1} amount`}
                    className="col-span-5 sm:col-span-2 min-h-[42px] px-2.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted tabular-nums"
                  />
                  <input
                    type="text"
                    value={ing.unit}
                    maxLength={BLUEPRINT_LIMITS.ingredientUnitMax}
                    onChange={(e) => updateIngredient(idx, 'unit', e.target.value)}
                    placeholder="Unit"
                    aria-label={`Ingredient ${idx + 1} unit`}
                    className="col-span-5 sm:col-span-2 min-h-[42px] px-2.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                  />
                  <input
                    type="text"
                    value={ing.name}
                    maxLength={BLUEPRINT_LIMITS.ingredientNameMax}
                    onChange={(e) => updateIngredient(idx, 'name', e.target.value)}
                    placeholder="Ingredient name"
                    aria-label={`Ingredient ${idx + 1} name`}
                    className="order-4 sm:order-none col-span-12 sm:col-span-7 min-h-[42px] px-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ingredient ${idx + 1}`}
                    onClick={() =>
                      setIngredients((prev) =>
                        prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ ...EMPTY_INGREDIENT }]
                      )
                    }
                    className="order-3 sm:order-none col-span-2 sm:col-span-1 min-h-[40px] flex items-center justify-center rounded-lg text-muted hover:text-[#8F2D24] hover:bg-oat/50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {ingredients.length < BLUEPRINT_LIMITS.ingredientsMax && (
              <button
                type="button"
                onClick={() => setIngredients((prev) => [...prev, { ...EMPTY_INGREDIENT }])}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-oat hover:bg-beige text-xs font-medium text-espresso cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add ingredient
              </button>
            )}
          </div>

          {/* Method Steps */}
          <div className="pt-5 border-t border-walnut-line space-y-3">
            <h3 className="font-display text-base font-semibold text-espresso">
              Cooking instructions *
            </h3>
            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="mt-2.5 w-6 h-6 shrink-0 rounded-full bg-oat text-xs font-semibold text-espresso flex items-center justify-center tabular-nums">
                    {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    maxLength={BLUEPRINT_LIMITS.stepMax}
                    value={step}
                    onChange={(e) =>
                      setSteps((prev) => prev.map((s, i) => (i === idx ? e.target.value : s)))
                    }
                    placeholder={`Describe step ${idx + 1}...`}
                    className="flex-1 p-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted leading-relaxed"
                  />
                  <div className="flex flex-col gap-0.5 pt-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      aria-label="Move step up"
                      className="p-1 text-muted hover:text-espresso disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === steps.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      aria-label="Move step down"
                      className="p-1 text-muted hover:text-espresso disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSteps((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : ['']))
                      }
                      aria-label={`Remove step ${idx + 1}`}
                      className="p-1 text-muted hover:text-[#8F2D24] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {steps.length < BLUEPRINT_LIMITS.stepsMax && (
              <button
                type="button"
                onClick={() => setSteps((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-oat hover:bg-beige text-xs font-medium text-espresso cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add step
              </button>
            )}
          </div>

          {/* Kitchen Notes */}
          <div className="pt-5 border-t border-walnut-line">
            <label htmlFor="rc-notes" className="block font-display text-base font-semibold text-espresso mb-2">
              Kitchen notes
            </label>
            <textarea
              id="rc-notes"
              rows={3}
              maxLength={BLUEPRINT_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tips, ingredient swaps, oven quirks, or who loved it..."
              className="w-full p-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted leading-relaxed"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 sm:px-7 py-4 border-t border-walnut-line bg-milk flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-oat hover:bg-beige text-espresso text-sm font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploadingPhoto}
            className="min-h-[44px] px-6 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : initialRecipe ? 'Save changes' : 'Save recipe'}
          </button>
        </div>
      </form>
    </div>
  );
}
