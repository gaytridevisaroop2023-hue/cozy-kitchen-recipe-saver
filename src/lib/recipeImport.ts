import { normalizeCategory, type Ingredient, type RecipeCategory } from '../types/recipe.ts';
import { BLUEPRINT_LIMITS, clampNumber, isSafePhotoUrl } from './scaling.ts';

export interface ImportedRecipeData {
  title: string;
  subtitle: string;
  category: RecipeCategory;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  photoUrl: string;
  source: string;
  ingredients: Ingredient[];
  steps: string[];
  notes: string;
  isPartial: boolean;
}

const MAX_URL_LENGTH = 2000;

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === 'localhost.localdomain' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === 'metadata'
  ) {
    return true;
  }

  // IPv4 literal check
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const parts = ipv4Match.slice(1).map(Number);
    if (parts.some((n) => n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  // IPv6 literal check (block loopback, unspecified, link-local, unique-local, mapped v4, NAT64, 6to4)
  if (host.includes(':')) {
    if (host === '::' || host === '::1' || host === '0:0:0:0:0:0:0:1') return true;
    if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) return true;
    if (host.startsWith('64:ff9b:') || host.startsWith('2002:')) return true;
    const mappedPrefixMatch = host.match(/^(?:::ffff:|0:0:0:0:0:ffff:)(.+)$/);
    if (mappedPrefixMatch) {
      const mapped = mappedPrefixMatch[1];
      const hexPairMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
      if (hexPairMatch) {
        const hi = parseInt(hexPairMatch[1], 16);
        const lo = parseInt(hexPairMatch[2], 16);
        const dotted = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateOrLocalHostname(dotted);
      }
      return isPrivateOrLocalHostname(mapped);
    }
  }

  return false;
}

export function validateImportUrl(
  rawUrl: string
): { valid: true; url: URL } | { valid: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please paste a recipe web address (URL).' };
  }
  if (trimmed.length > MAX_URL_LENGTH) {
    return { valid: false, error: 'That URL is too long. Please use a shorter link.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Please enter a valid web address starting with https:// or http://.',
    };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, error: 'Only http:// and https:// recipe links are supported.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URLs with embedded login credentials are not allowed.' };
  }
  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return {
      valid: false,
      error: 'Private or local network addresses cannot be imported.',
    };
  }
  return { valid: true, url: parsed };
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  ndash: '–',
  mdash: '—',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  deg: '°',
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&([a-zA-Z0-9]+);/g, (full, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? full);
}

function stripTags(value: string): string {
  return decodeHtmlEntities(value.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseIsoDurationMinutes(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return clampNumber(value, 0, BLUEPRINT_LIMITS.cookMax);
  }
  if (typeof value !== 'string') return 0;
  const trimmed = value.trim();
  if (!trimmed) return 0;
  const iso = trimmed.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i);
  if (iso) {
    const days = Number(iso[1] || 0);
    const hours = Number(iso[2] || 0);
    const minutes = Number(iso[3] || 0);
    const seconds = Number(iso[4] || 0);
    const total = days * 1440 + hours * 60 + minutes + (seconds >= 30 ? 1 : 0);
    return clampNumber(total, 0, BLUEPRINT_LIMITS.cookMax);
  }
  // Fallback plain text e.g. "1 hour 20 mins" or "45 min"
  let mins = 0;
  const hrMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
  const minMatch = trimmed.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
  if (hrMatch) mins += Number(hrMatch[1]) * 60;
  if (minMatch) mins += Number(minMatch[1]);
  return mins > 0 ? clampNumber(mins, 0, BLUEPRINT_LIMITS.cookMax) : 0;
}

export function parseYieldServings(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return clampNumber(value, BLUEPRINT_LIMITS.servingsMin, BLUEPRINT_LIMITS.servingsMax);
  }
  const str = Array.isArray(value) ? String(value[0] ?? '') : typeof value === 'string' ? value : '';
  const match = str.match(/\d+/);
  if (!match) return 4;
  return clampNumber(Number(match[0]), BLUEPRINT_LIMITS.servingsMin, BLUEPRINT_LIMITS.servingsMax);
}

export function parseIngredientLine(raw: string): Ingredient {
  const cleaned = stripTags(raw).replace(/^[-•*]\s*/, '').trim();
  if (!cleaned) return { amount: '', unit: '', name: '' };

  const m = cleaned.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+\s*[¼½¾⅓⅔⅛]|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛])\s*(cups?|cup|tablespoons?|tbsp\.?|teaspoons?|tsp\.?|ounces?|oz\.?|pounds?|lbs?\.?|lb\.?|kilograms?|kgs?\.?|kg|grams?|g|liters?|litres?|l|milliliters?|ml|cloves?|slices?|sprigs?|leaves?|bunches?|bunch|cans?|can|heads?|head|pcs?|pieces?|piece|pinch(?:es)?)?\s+(.+)$/i
  );
  if (m) {
    return {
      amount: m[1].trim().slice(0, BLUEPRINT_LIMITS.ingredientAmountMax),
      unit: (m[2] || '').replace(/\.$/, '').trim().slice(0, BLUEPRINT_LIMITS.ingredientUnitMax),
      name: m[3].trim().slice(0, BLUEPRINT_LIMITS.ingredientNameMax),
    };
  }
  return {
    amount: '',
    unit: '',
    name: cleaned.slice(0, BLUEPRINT_LIMITS.ingredientNameMax),
  };
}

function mapSchemaCategory(raw: unknown): RecipeCategory {
  const text = (Array.isArray(raw) ? raw.join(' ') : String(raw || '')).toLowerCase();
  if (/breakfast|brunch|pancake|omelette|porridge|granola/.test(text)) return 'Breakfast';
  if (/dessert|sweet|cake|cookie|pie|pudding|brownie|ice cream|halwa|kheer/.test(text)) return 'Desserts';
  if (/snack|appetizer|starter|side|dip|sandwich|chaat/.test(text)) return 'Snacks';
  if (/lunch|salad|soup|bowl|wrap/.test(text)) return 'Lunch';
  return normalizeCategory(Array.isArray(raw) ? String(raw[0] || 'Dinner') : String(raw || 'Dinner'));
}

function extractImageUrl(raw: unknown): string {
  const candidate = Array.isArray(raw)
    ? raw[0]
    : typeof raw === 'object' && raw !== null && 'url' in raw
      ? (raw as { url?: unknown }).url
      : raw;
  const str = typeof candidate === 'object' && candidate !== null && 'url' in candidate
    ? String((candidate as { url?: unknown }).url || '')
    : typeof candidate === 'string'
      ? candidate
      : '';
  const trimmed = str.trim();
  return trimmed && isSafePhotoUrl(trimmed) ? trimmed : '';
}

function extractSteps(raw: unknown): string[] {
  const steps: string[] = [];
  const visit = (item: unknown) => {
    if (!item) return;
    if (typeof item === 'string') {
      const cleaned = stripTags(item);
      if (cleaned) steps.push(cleaned.slice(0, BLUEPRINT_LIMITS.stepMax));
      return;
    }
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }
    if (typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      if (Array.isArray(obj.itemListElement)) {
        obj.itemListElement.forEach(visit);
        return;
      }
      if (typeof obj.text === 'string') {
        const cleaned = stripTags(obj.text);
        if (cleaned) steps.push(cleaned.slice(0, BLUEPRINT_LIMITS.stepMax));
      } else if (typeof obj.name === 'string') {
        const cleaned = stripTags(obj.name);
        if (cleaned) steps.push(cleaned.slice(0, BLUEPRINT_LIMITS.stepMax));
      }
    }
  };
  visit(raw);
  return steps.slice(0, BLUEPRINT_LIMITS.stepsMax);
}

function hasRecipeType(obj: Record<string, unknown>): boolean {
  const typeVal = obj['@type'];
  if (typeof typeVal === 'string') {
    return typeVal.toLowerCase() === 'recipe' || typeVal.toLowerCase().endsWith('/recipe');
  }
  if (Array.isArray(typeVal)) {
    return typeVal.some(
      (t) => typeof t === 'string' && (t.toLowerCase() === 'recipe' || t.toLowerCase().endsWith('/recipe'))
    );
  }
  return false;
}

function findRecipeNode(parsed: unknown): Record<string, unknown> | null {
  if (!parsed) return null;
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      const found = findRecipeNode(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (hasRecipeType(obj)) return obj;
    if (Array.isArray(obj['@graph'])) {
      return findRecipeNode(obj['@graph']);
    }
    if (obj.mainEntity) {
      return findRecipeNode(obj.mainEntity);
    }
  }
  return null;
}

function extractMetaContent(html: string, keys: string[]): string {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx1 = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      'i'
    );
    const rx2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      'i'
    );
    const match = html.match(rx1) || html.match(rx2);
    if (match?.[1]) {
      return decodeHtmlEntities(match[1].trim());
    }
  }
  return '';
}

function extractHostLabel(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./i, '').slice(0, BLUEPRINT_LIMITS.sourceMax);
  } catch {
    return '';
  }
}

export function extractRecipeFromHtml(
  html: string,
  sourceUrl: string
): ImportedRecipeData | null {
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  let recipeNode: Record<string, unknown> | null = null;

  while ((match = scriptRegex.exec(html)) !== null) {
    const body = match[1]?.trim();
    if (!body) continue;
    try {
      const json = JSON.parse(body);
      const found = findRecipeNode(json);
      if (found) {
        recipeNode = found;
        break;
      }
    } catch {
      // Skip malformed JSON-LD block and keep scanning
    }
  }

  const hostLabel = extractHostLabel(sourceUrl);

  if (recipeNode) {
    const title = stripTags(String(recipeNode.name || '')).slice(0, BLUEPRINT_LIMITS.titleMax);
    const subtitle = stripTags(String(recipeNode.description || '')).slice(
      0,
      BLUEPRINT_LIMITS.subtitleMax
    );
    const prepMinutes = parseIsoDurationMinutes(recipeNode.prepTime);
    const rawCook = parseIsoDurationMinutes(recipeNode.cookTime);
    const totalMinutes = parseIsoDurationMinutes(recipeNode.totalTime);
    const cookMinutes =
      rawCook > 0 ? rawCook : totalMinutes > prepMinutes ? totalMinutes - prepMinutes : 0;
    const servings = parseYieldServings(recipeNode.recipeYield);
    const photoUrl = extractImageUrl(recipeNode.image);
    const category = mapSchemaCategory(recipeNode.recipeCategory || recipeNode.keywords);

    const rawIngredients = Array.isArray(recipeNode.recipeIngredient)
      ? recipeNode.recipeIngredient
      : typeof recipeNode.ingredients === 'string'
        ? recipeNode.ingredients.split('\n')
        : Array.isArray(recipeNode.ingredients)
          ? recipeNode.ingredients
          : [];

    const ingredients = rawIngredients
      .map((item) => parseIngredientLine(String(item ?? '')))
      .filter((ing) => ing.name.length > 0)
      .slice(0, BLUEPRINT_LIMITS.ingredientsMax);

    const steps = extractSteps(recipeNode.recipeInstructions);

    if (title || ingredients.length > 0 || steps.length > 0) {
      return {
        title: title || 'Imported Recipe',
        subtitle,
        category,
        prepMinutes: clampNumber(prepMinutes, 0, BLUEPRINT_LIMITS.prepMax),
        cookMinutes: clampNumber(cookMinutes, 0, BLUEPRINT_LIMITS.cookMax),
        servings,
        photoUrl,
        source: hostLabel,
        ingredients,
        steps,
        notes: sourceUrl.length <= 240 ? `Imported from ${sourceUrl}` : `Imported from ${hostLabel}`,
        isPartial: ingredients.length === 0 || steps.length === 0,
      };
    }
  }

  // OpenGraph / basic title fallback when page has no structured Recipe JSON-LD
  const ogTitle = extractMetaContent(html, ['og:title', 'twitter:title']);
  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = stripTags(ogTitle || titleTagMatch?.[1] || '').slice(0, BLUEPRINT_LIMITS.titleMax);
  const description = stripTags(
    extractMetaContent(html, ['og:description', 'description', 'twitter:description'])
  ).slice(0, BLUEPRINT_LIMITS.subtitleMax);
  const ogImage = extractMetaContent(html, ['og:image', 'twitter:image']);
  const safeImage = ogImage && isSafePhotoUrl(ogImage) ? ogImage : '';

  if (!title) {
    return null;
  }

  return {
    title,
    subtitle: description,
    category: 'Dinner',
    prepMinutes: 15,
    cookMinutes: 25,
    servings: 4,
    photoUrl: safeImage,
    source: hostLabel,
    ingredients: [],
    steps: [],
    notes: sourceUrl.length <= 240 ? `Imported from ${sourceUrl}` : `Imported from ${hostLabel}`,
    isPartial: true,
  };
}
