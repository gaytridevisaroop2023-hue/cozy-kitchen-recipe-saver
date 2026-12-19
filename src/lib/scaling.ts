import type { CardTone, Ingredient, RecipeCategory, RecipeDifficulty, RecipeDraft } from '../types/recipe';

export const BLUEPRINT_LIMITS = {
  titleMax: 100,
  subtitleMax: 180,
  notesMax: 1200,
  sourceMax: 120,
  photoUrlMax: 500,
  photoKeyMax: 64,
  collectionNameMax: 50,
  collectionDescMax: 160,
  groceryLabelMax: 160,
  ingredientAmountMax: 24,
  ingredientUnitMax: 24,
  ingredientNameMax: 120,
  ingredientsMax: 40,
  stepMax: 600,
  stepsMax: 30,
  prepMax: 600,
  cookMax: 1440,
  servingsMin: 1,
  servingsMax: 48,
} as const;

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const OPTIONAL_ID_PATTERN = /^[a-zA-Z0-9_-]*$/;
const SAFE_HTTPS_PATTERN = /^https:\/\/[^\s]+$/;

export function isValidIdString(value: string): boolean {
  return value.length >= 1 && value.length <= 128 && ID_PATTERN.test(value);
}

export function isSafePhotoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > BLUEPRINT_LIMITS.photoUrlMax) return false;
  return SAFE_HTTPS_PATTERN.test(trimmed);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function sanitizeRecipeDraft(draft: RecipeDraft): {
  valid: boolean;
  error?: string;
  data?: {
    title: string;
    subtitle: string;
    category: RecipeCategory;
    prepMinutes: number;
    cookMinutes: number;
    servings: number;
    difficulty: RecipeDifficulty;
    photoKey: string;
    photoUrl: string;
    cardTone: CardTone;
    ingredients: Ingredient[];
    steps: string[];
    notes: string;
    source: string;
    collectionId: string;
    isFavorite: boolean;
  };
} {
  const title = draft.title.trim().slice(0, BLUEPRINT_LIMITS.titleMax);
  if (!title) {
    return { valid: false, error: 'Please add a recipe title.' };
  }

  const photoUrl = draft.photoUrl.trim();
  if (!isSafePhotoUrl(photoUrl)) {
    return {
      valid: false,
      error: 'Custom photo links must start with https:// and stay under 500 characters.',
    };
  }

  const cleanIngredients = draft.ingredients
    .map((ing) => ({
      amount: ing.amount.trim().slice(0, BLUEPRINT_LIMITS.ingredientAmountMax),
      unit: ing.unit.trim().slice(0, BLUEPRINT_LIMITS.ingredientUnitMax),
      name: ing.name.trim().slice(0, BLUEPRINT_LIMITS.ingredientNameMax),
    }))
    .filter((ing) => ing.name.length > 0)
    .slice(0, BLUEPRINT_LIMITS.ingredientsMax);

  if (cleanIngredients.length === 0) {
    return { valid: false, error: 'Add at least one ingredient before saving.' };
  }

  const cleanSteps = draft.steps
    .map((step) => step.trim().slice(0, BLUEPRINT_LIMITS.stepMax))
    .filter((step) => step.length > 0)
    .slice(0, BLUEPRINT_LIMITS.stepsMax);

  if (cleanSteps.length === 0) {
    return { valid: false, error: 'Add at least one step so you can follow along later.' };
  }

  const photoKey = ID_PATTERN.test(draft.photoKey)
    ? draft.photoKey.slice(0, BLUEPRINT_LIMITS.photoKeyMax)
    : 'none';

  const collectionId = OPTIONAL_ID_PATTERN.test(draft.collectionId)
    ? draft.collectionId.slice(0, 128)
    : '';

  return {
    valid: true,
    data: {
      title,
      subtitle: draft.subtitle.trim().slice(0, BLUEPRINT_LIMITS.subtitleMax),
      category: draft.category,
      prepMinutes: clampNumber(draft.prepMinutes, 0, BLUEPRINT_LIMITS.prepMax),
      cookMinutes: clampNumber(draft.cookMinutes, 0, BLUEPRINT_LIMITS.cookMax),
      servings: clampNumber(
        draft.servings,
        BLUEPRINT_LIMITS.servingsMin,
        BLUEPRINT_LIMITS.servingsMax
      ),
      difficulty: draft.difficulty,
      photoKey,
      photoUrl,
      cardTone: draft.cardTone,
      ingredients: cleanIngredients,
      steps: cleanSteps,
      notes: draft.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMax),
      source: draft.source.trim().slice(0, BLUEPRINT_LIMITS.sourceMax),
      collectionId,
      isFavorite: Boolean(draft.isFavorite),
    },
  };
}

export function formatMinutes(total: number): string {
  if (!total || total <= 0) return '0 min';
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
}

const FRACTION_SYMBOLS: Record<string, string> = {
  '0.125': '⅛',
  '0.25': '¼',
  '0.333': '⅓',
  '0.5': '½',
  '0.667': '⅔',
  '0.75': '¾',
};

function parseAmountToNumber(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/¼/g, ' 1/4')
    .replace(/½/g, ' 1/2')
    .replace(/¾/g, ' 3/4')
    .replace(/⅓/g, ' 1/3')
    .replace(/⅔/g, ' 2/3')
    .replace(/⅛/g, ' 1/8')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;

  // Mixed number e.g. "1 1/2"
  const mixed = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (den === 0) return null;
    return whole + num / den;
  }

  // Simple fraction e.g. "3/4"
  const frac = cleaned.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den === 0) return null;
    return num / den;
  }

  // Plain decimal/integer
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    return Number(cleaned);
  }

  return null;
}

function formatScaledNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const whole = Math.floor(value);
  const rem = value - whole;

  if (rem < 0.04) return String(whole);
  if (rem > 0.96) return String(whole + 1);

  const candidates = [0.125, 0.25, 0.333, 0.5, 0.667, 0.75];
  let best = candidates[0];
  let bestDiff = Math.abs(rem - best);
  for (const c of candidates) {
    const d = Math.abs(rem - c);
    if (d < bestDiff) {
      best = c;
      bestDiff = d;
    }
  }

  if (bestDiff < 0.05) {
    const sym = FRACTION_SYMBOLS[String(best)];
    return whole > 0 ? `${whole} ${sym}` : sym;
  }

  return Number(value.toFixed(1)).toString();
}

export function scaleAmount(raw: string, factor: number): string {
  const trimmed = raw.trim();
  if (!trimmed || factor === 1) return trimmed;
  const num = parseAmountToNumber(trimmed);
  if (num === null) return trimmed;
  return formatScaledNumber(num * factor);
}

export function formatIngredientLine(ing: Ingredient, factor = 1): string {
  const amt = scaleAmount(ing.amount, factor);
  const parts = [amt, ing.unit.trim(), ing.name.trim()].filter(Boolean);
  return parts.join(' ').slice(0, BLUEPRINT_LIMITS.groceryLabelMax);
}
