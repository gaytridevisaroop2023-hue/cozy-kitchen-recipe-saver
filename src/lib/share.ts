import {
  normalizeCategory,
  type CardTone,
  type Ingredient,
  type Recipe,
  type RecipeDifficulty,
  type SharedRecipe,
} from '../types/recipe';
import { isUploadedPhotoKey } from './imageStore';
import { BLUEPRINT_LIMITS, isSafePhotoUrl, sanitizeRecipeDraft } from './scaling';

const VALID_TONES = new Set<CardTone>(['oat', 'sage', 'honey', 'cocoa', 'berry', 'linen']);
const VALID_DIFFICULTIES = new Set<RecipeDifficulty>(['Easy', 'Moderate', 'Weekend']);

export function generateShareId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `sh-${hex}`;
  }
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sh-${crypto.randomUUID().replace(/-/g, '')}`;
  }
  const part1 = Math.random().toString(36).slice(2, 12);
  const part2 = Math.random().toString(36).slice(2, 12);
  return `sh-${Date.now().toString(36)}-${part1}${part2}`.slice(0, 40);
}

export function buildCloudShareUrl(shareId: string): string {
  return `${window.location.origin}${window.location.pathname}#share=${encodeURIComponent(shareId)}`;
}

export function sanitizePhotoKeyForSharing(photoKey: string): string {
  if (!photoKey || isUploadedPhotoKey(photoKey)) return 'none';
  return /^[a-zA-Z0-9_-]+$/.test(photoKey)
    ? photoKey.slice(0, BLUEPRINT_LIMITS.photoKeyMax)
    : 'none';
}

interface EncodedSharedPayload {
  v: 1;
  a: string; // authorName
  t: string; // title
  s: string; // subtitle
  c: string; // category
  p: number; // prepMinutes
  k: number; // cookMinutes
  y: number; // servings
  d: string; // difficulty
  pk: string; // photoKey
  pu: string; // photoUrl
  tn: string; // cardTone
  i: Ingredient[];
  st: string[];
  n: string; // notes
  sr: string; // source
}

function utf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildLocalShareUrl(recipe: Recipe, authorName = ''): string {
  const payload: EncodedSharedPayload = {
    v: 1,
    a: authorName.trim().slice(0, 80),
    t: recipe.title.slice(0, BLUEPRINT_LIMITS.titleMax),
    s: recipe.subtitle.slice(0, BLUEPRINT_LIMITS.subtitleMax),
    c: recipe.category,
    p: recipe.prepMinutes,
    k: recipe.cookMinutes,
    y: recipe.servings,
    d: recipe.difficulty,
    pk: sanitizePhotoKeyForSharing(recipe.photoKey),
    pu: isSafePhotoUrl(recipe.photoUrl) ? recipe.photoUrl.trim().slice(0, BLUEPRINT_LIMITS.photoUrlMax) : '',
    tn: recipe.cardTone,
    i: recipe.ingredients.slice(0, BLUEPRINT_LIMITS.ingredientsMax),
    st: recipe.steps.slice(0, BLUEPRINT_LIMITS.stepsMax),
    n: recipe.notes.slice(0, BLUEPRINT_LIMITS.notesMax),
    sr: recipe.source.slice(0, BLUEPRINT_LIMITS.sourceMax),
  };
  const encoded = utf8ToBase64Url(JSON.stringify(payload));
  return `${window.location.origin}${window.location.pathname}#shared=${encoded}`;
}

export function decodeLocalSharePayload(encoded: string): SharedRecipe | null {
  try {
    if (!encoded || encoded.length > 24000) return null;
    const raw = JSON.parse(base64UrlToUtf8(encoded)) as Partial<EncodedSharedPayload>;
    if (!raw || raw.v !== 1 || typeof raw.t !== 'string') return null;

    const candidateIngredients: Ingredient[] = Array.isArray(raw.i)
      ? raw.i
          .filter((item): item is Ingredient => Boolean(item && typeof item === 'object'))
          .map((item) => ({
            amount: String(item.amount ?? ''),
            unit: String(item.unit ?? ''),
            name: String(item.name ?? ''),
          }))
      : [];

    const candidateSteps: string[] = Array.isArray(raw.st)
      ? raw.st.map((step) => String(step ?? ''))
      : [];

    const difficulty: RecipeDifficulty = VALID_DIFFICULTIES.has(raw.d as RecipeDifficulty)
      ? (raw.d as RecipeDifficulty)
      : 'Easy';

    const cardTone: CardTone = VALID_TONES.has(raw.tn as CardTone)
      ? (raw.tn as CardTone)
      : 'oat';

    const sanitized = sanitizeRecipeDraft({
      title: String(raw.t || ''),
      subtitle: String(raw.s || ''),
      category: normalizeCategory(String(raw.c || 'Dinner')),
      prepMinutes: Number(raw.p || 0),
      cookMinutes: Number(raw.k || 0),
      servings: Number(raw.y || 1),
      difficulty,
      photoKey: sanitizePhotoKeyForSharing(String(raw.pk || 'none')),
      photoUrl: String(raw.pu || ''),
      cardTone,
      ingredients: candidateIngredients,
      steps: candidateSteps,
      notes: String(raw.n || ''),
      source: String(raw.sr || ''),
      collectionId: '',
      isFavorite: false,
    });

    if (!sanitized.valid || !sanitized.data) return null;

    return {
      shareId: '',
      ownerId: '',
      sourceRecipeId: '',
      authorName: String(raw.a || '').trim().slice(0, 80),
      ...sanitized.data,
      isLocalLink: true,
    };
  } catch {
    return null;
  }
}

export function buildReadableRecipeText(recipe: Recipe, shareUrl?: string): string {
  const lines: string[] = [recipe.title];
  if (recipe.subtitle) lines.push(recipe.subtitle);
  lines.push(
    `${recipe.category} · Prep ${recipe.prepMinutes} min · Cook ${recipe.cookMinutes} min · Serves ${recipe.servings}`
  );
  lines.push('');
  lines.push('Ingredients:');
  recipe.ingredients.forEach((ing) => {
    lines.push(`- ${[ing.amount, ing.unit, ing.name].filter(Boolean).join(' ')}`);
  });
  lines.push('');
  lines.push('Instructions:');
  recipe.steps.forEach((step, idx) => {
    lines.push(`${idx + 1}. ${step}`);
  });
  if (recipe.notes) {
    lines.push('');
    lines.push(`Notes: ${recipe.notes}`);
  }
  if (shareUrl) {
    lines.push('');
    lines.push(`View recipe: ${shareUrl}`);
  }
  return lines.join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea selection copy
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
