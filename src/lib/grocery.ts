import type { GroceryItem } from '../types/recipe';
import { BLUEPRINT_LIMITS } from './scaling';

export const GROCERY_UNITS = [
  { value: '', label: 'Unit' },
  { value: 'kg', label: 'kg' },
  { value: 'g', label: 'g' },
  { value: 'l', label: 'L' },
  { value: 'ml', label: 'ml' },
  { value: 'lb', label: 'lb' },
  { value: 'oz', label: 'oz' },
  { value: 'cup', label: 'cup' },
  { value: 'tbsp', label: 'tbsp' },
  { value: 'tsp', label: 'tsp' },
  { value: 'pcs', label: 'pcs' },
  { value: 'bunch', label: 'bunch' },
  { value: 'head', label: 'head' },
  { value: 'bulb', label: 'bulb' },
  { value: 'pack', label: 'pack' },
  { value: 'bottle', label: 'bottle' },
  { value: 'jar', label: 'jar' },
  { value: 'pinch', label: 'pinch' },
] as const;

const KNOWN_UNIT_ALIASES: Record<string, string> = {
  kg: 'kg',
  kgs: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  g: 'g',
  gram: 'g',
  grams: 'g',
  l: 'l',
  liter: 'l',
  liters: 'l',
  litre: 'l',
  litres: 'l',
  ml: 'ml',
  lb: 'lb',
  lbs: 'lb',
  pound: 'lb',
  pounds: 'lb',
  oz: 'oz',
  ounce: 'oz',
  ounces: 'oz',
  cup: 'cup',
  cups: 'cup',
  tbsp: 'tbsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  tsp: 'tsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  pc: 'pcs',
  pcs: 'pcs',
  piece: 'pcs',
  pieces: 'pcs',
  bunch: 'bunch',
  bunches: 'bunch',
  head: 'head',
  heads: 'head',
  bulb: 'bulb',
  bulbs: 'bulb',
  pack: 'pack',
  packs: 'pack',
  packet: 'pack',
  packets: 'pack',
  bottle: 'bottle',
  bottles: 'bottle',
  jar: 'jar',
  jars: 'jar',
  pinch: 'pinch',
};

const UNICODE_FRACTIONS: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 0.125,
};

export interface ParsedGroceryItem {
  quantity: string;
  unit: string;
  name: string;
}

export function formatGroceryLabel(quantity: string, unit: string, name: string): string {
  const parts = [quantity.trim(), unit.trim(), name.trim()].filter(Boolean);
  return parts.join(' ').slice(0, BLUEPRINT_LIMITS.groceryLabelMax);
}

export function parseGroceryLabel(label: string): ParsedGroceryItem {
  const trimmed = label.trim();
  if (!trimmed) return { quantity: '', unit: '', name: '' };

  // Match leading quantity (integer, decimal, simple/mixed fraction, or unicode fraction)
  const qtyMatch = trimmed.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+\s*[¼½¾⅓⅔⅛]|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛])\s+(.+)$/
  );
  if (!qtyMatch) {
    return { quantity: '', unit: '', name: trimmed };
  }

  const quantity = qtyMatch[1].trim();
  const rest = qtyMatch[2].trim();
  const firstSpace = rest.indexOf(' ');
  if (firstSpace === -1) {
    return { quantity, unit: '', name: rest };
  }

  const candidateUnit = rest.slice(0, firstSpace).toLowerCase().replace(/[.,]/g, '');
  const mappedUnit = KNOWN_UNIT_ALIASES[candidateUnit];
  if (mappedUnit) {
    return {
      quantity,
      unit: mappedUnit,
      name: rest.slice(firstSpace + 1).trim(),
    };
  }

  return { quantity, unit: '', name: rest };
}

export function parseQuantityValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (UNICODE_FRACTIONS[trimmed] !== undefined) {
    return UNICODE_FRACTIONS[trimmed];
  }
  const mixedUnicode = trimmed.match(/^(\d+)\s*([¼½¾⅓⅔⅛])$/);
  if (mixedUnicode) {
    return Number(mixedUnicode[1]) + UNICODE_FRACTIONS[mixedUnicode[2]];
  }
  const mixed = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const den = Number(mixed[3]);
    return den > 0 ? Number(mixed[1]) + Number(mixed[2]) / den : null;
  }
  const frac = trimmed.match(/^(\d+)\/(\d+)$/);
  if (frac) {
    const den = Number(frac[2]);
    return den > 0 ? Number(frac[1]) / den : null;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function formatQuantityValue(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const rounded = Math.round(value * 100) / 100;
  const whole = Math.floor(rounded);
  const rem = rounded - whole;

  const fractions: [number, string][] = [
    [0.25, '1/4'],
    [1 / 3, '1/3'],
    [0.5, '1/2'],
    [2 / 3, '2/3'],
    [0.75, '3/4'],
  ];

  if (rem < 0.04) return String(whole);
  if (rem > 0.96) return String(whole + 1);
  for (const [val, label] of fractions) {
    if (Math.abs(rem - val) < 0.06) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }
  return rounded % 1 === 0 ? String(rounded) : String(Number(rounded.toFixed(2)));
}

export function normalizeIngredientKey(name: string): string {
  let clean = name.toLowerCase().trim();
  // Drop trailing prep notes after a comma (e.g. "tomatoes, finely chopped")
  const commaIdx = clean.indexOf(',');
  if (commaIdx > 2) {
    clean = clean.slice(0, commaIdx);
  }
  // Drop parenthetical hints (e.g. "(optional)")
  clean = clean.replace(/\([^)]*\)/g, '');
  clean = clean.replace(/\b(fresh|ripe|medium|large|small|finely|chopped|sliced|diced|peeled)\b/g, ' ');
  clean = clean.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  // Simple singularization for common produce/pantry staples
  const words = clean.split(' ').filter(Boolean);
  if (words.length > 0) {
    const last = words[words.length - 1];
    const singularMap: Record<string, string> = {
      tomatoes: 'tomato',
      potatoes: 'potato',
      onions: 'onion',
      carrots: 'carrot',
      chillies: 'chilli',
      chilies: 'chilli',
      chiles: 'chilli',
      cloves: 'clove',
      eggs: 'egg',
      leaves: 'leaf',
      lemons: 'lemon',
      peppers: 'pepper',
      scallions: 'scallion',
    };
    words[words.length - 1] = singularMap[last] ?? last;
  }
  return words.join(' ');
}

function tryCombineQuantities(
  aQty: string,
  aUnit: string,
  bQty: string,
  bUnit: string
): { quantity: string; unit: string } | null {
  const aVal = parseQuantityValue(aQty);
  const bVal = parseQuantityValue(bQty);
  if (aVal === null || bVal === null) return null;

  const ua = aUnit.toLowerCase();
  const ub = bUnit.toLowerCase();

  if (ua === ub) {
    return { quantity: formatQuantityValue(aVal + bVal), unit: aUnit };
  }

  // Compatible metric weight conversion (g <-> kg)
  if ((ua === 'g' && ub === 'kg') || (ua === 'kg' && ub === 'g')) {
    const grams = (ua === 'kg' ? aVal * 1000 : aVal) + (ub === 'kg' ? bVal * 1000 : bVal);
    if (grams >= 1000) {
      return { quantity: formatQuantityValue(grams / 1000), unit: 'kg' };
    }
    return { quantity: formatQuantityValue(grams), unit: 'g' };
  }

  // Compatible metric volume conversion (ml <-> l)
  if ((ua === 'ml' && ub === 'l') || (ua === 'l' && ub === 'ml')) {
    const ml = (ua === 'l' ? aVal * 1000 : aVal) + (ub === 'l' ? bVal * 1000 : bVal);
    if (ml >= 1000) {
      return { quantity: formatQuantityValue(ml / 1000), unit: 'l' };
    }
    return { quantity: formatQuantityValue(ml), unit: 'ml' };
  }

  // Compatible US volume conversion (tsp <-> tbsp <-> cup)
  const usVolumeTsp: Record<string, number> = { tsp: 1, tbsp: 3, cup: 48 };
  if (ua in usVolumeTsp && ub in usVolumeTsp) {
    const totalTsp = aVal * usVolumeTsp[ua] + bVal * usVolumeTsp[ub];
    if (totalTsp >= 48) {
      return { quantity: formatQuantityValue(totalTsp / 48), unit: 'cup' };
    }
    if (totalTsp >= 3) {
      return { quantity: formatQuantityValue(totalTsp / 3), unit: 'tbsp' };
    }
    return { quantity: formatQuantityValue(totalTsp), unit: 'tsp' };
  }

  // Compatible US weight conversion (oz <-> lb)
  if ((ua === 'oz' && ub === 'lb') || (ua === 'lb' && ub === 'oz')) {
    const totalOz = (ua === 'lb' ? aVal * 16 : aVal) + (ub === 'lb' ? bVal * 16 : bVal);
    if (totalOz >= 16) {
      return { quantity: formatQuantityValue(totalOz / 16), unit: 'lb' };
    }
    return { quantity: formatQuantityValue(totalOz), unit: 'oz' };
  }

  // Compatible count items (unitless <-> pcs)
  if ((ua === '' && ub === 'pcs') || (ua === 'pcs' && ub === '')) {
    return { quantity: formatQuantityValue(aVal + bVal), unit: 'pcs' };
  }

  return null;
}

function mergeRecipeTitles(existing: string, incoming: string): string {
  const parts = existing
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const cleanIncoming = incoming.trim();
  if (cleanIncoming && !parts.some((p) => p.toLowerCase() === cleanIncoming.toLowerCase())) {
    parts.push(cleanIncoming);
  }
  return parts.join(', ').slice(0, 100);
}

export interface GroceryMergeResult {
  updates: { item: GroceryItem; nextLabel: string; nextRecipeTitle: string }[];
  creates: { label: string; recipeTitle: string }[];
  mergedCount: number;
  skippedCount: number;
}

export function computeGroceryMerge(
  existingUnchecked: GroceryItem[],
  incoming: { label: string; recipeTitle: string }[]
): GroceryMergeResult {
  type WorkingSlot = {
    sourceItem?: GroceryItem;
    parsed: ParsedGroceryItem;
    key: string;
    label: string;
    recipeTitle: string;
    dirty: boolean;
  };

  const slots: WorkingSlot[] = existingUnchecked.map((item) => {
    const parsed = parseGroceryLabel(item.label);
    return {
      sourceItem: item,
      parsed,
      key: normalizeIngredientKey(parsed.name),
      label: item.label,
      recipeTitle: item.recipeTitle,
      dirty: false,
    };
  });

  let mergedCount = 0;
  let skippedCount = 0;

  for (const raw of incoming) {
    const cleanLabel = raw.label.trim().slice(0, BLUEPRINT_LIMITS.groceryLabelMax);
    if (!cleanLabel) continue;

    const parsed = parseGroceryLabel(cleanLabel);
    const key = normalizeIngredientKey(parsed.name);

    // 1. Exact text duplicate -> skip cleanly (avoid doubling identical line)
    const exactMatch = slots.find(
      (s) => s.label.trim().toLowerCase() === cleanLabel.toLowerCase()
    );
    if (exactMatch) {
      const nextRecipeTitle = mergeRecipeTitles(exactMatch.recipeTitle, raw.recipeTitle);
      if (nextRecipeTitle !== exactMatch.recipeTitle) {
        exactMatch.recipeTitle = nextRecipeTitle;
        exactMatch.dirty = true;
      }
      skippedCount += 1;
      continue;
    }

    // 2. Same normalized ingredient with compatible unit & numeric qty -> merge quantities
    let merged = false;
    if (key) {
      for (const slot of slots) {
        if (slot.key !== key) continue;
        const combined = tryCombineQuantities(
          slot.parsed.quantity,
          slot.parsed.unit,
          parsed.quantity,
          parsed.unit
        );
        if (combined) {
          const bestName =
            slot.parsed.name.length <= parsed.name.length ? slot.parsed.name : parsed.name;
          const nextLabel = formatGroceryLabel(combined.quantity, combined.unit, bestName);
          slot.parsed = { quantity: combined.quantity, unit: combined.unit, name: bestName };
          slot.label = nextLabel;
          slot.recipeTitle = mergeRecipeTitles(slot.recipeTitle, raw.recipeTitle);
          slot.dirty = true;
          mergedCount += 1;
          merged = true;
          break;
        }
      }
    }

    if (!merged) {
      slots.push({
        parsed,
        key,
        label: cleanLabel,
        recipeTitle: raw.recipeTitle.slice(0, 100),
        dirty: true,
      });
    }
  }

  const updates: GroceryMergeResult['updates'] = [];
  const creates: GroceryMergeResult['creates'] = [];

  for (const slot of slots) {
    if (slot.sourceItem) {
      if (slot.dirty) {
        updates.push({
          item: slot.sourceItem,
          nextLabel: slot.label,
          nextRecipeTitle: slot.recipeTitle,
        });
      }
    } else if (creates.length < 40) {
      creates.push({
        label: slot.label,
        recipeTitle: slot.recipeTitle,
      });
    }
  }

  return { updates, creates, mergedCount, skippedCount };
}

export interface GroceryConsolidationResult {
  updates: { item: GroceryItem; nextLabel: string; nextRecipeTitle: string }[];
  deleteIds: string[];
  mergedCount: number;
}

export function consolidateGroceryList(uncheckedItems: GroceryItem[]): GroceryConsolidationResult {
  if (uncheckedItems.length < 2) {
    return { updates: [], deleteIds: [], mergedCount: 0 };
  }

  type KeptSlot = {
    sourceItem: GroceryItem;
    parsed: ParsedGroceryItem;
    key: string;
    label: string;
    recipeTitle: string;
    dirty: boolean;
  };

  const kept: KeptSlot[] = [];
  const deleteIds: string[] = [];
  let mergedCount = 0;

  for (const item of uncheckedItems) {
    const parsed = parseGroceryLabel(item.label);
    const key = normalizeIngredientKey(parsed.name);

    const exact = kept.find(
      (s) => s.label.trim().toLowerCase() === item.label.trim().toLowerCase()
    );
    if (exact) {
      const nextRecipeTitle = mergeRecipeTitles(exact.recipeTitle, item.recipeTitle);
      if (nextRecipeTitle !== exact.recipeTitle) {
        exact.recipeTitle = nextRecipeTitle;
        exact.dirty = true;
      }
      deleteIds.push(item.id);
      mergedCount += 1;
      continue;
    }

    let mergedIntoExisting = false;
    if (key) {
      for (const slot of kept) {
        if (slot.key !== key) continue;
        const combined = tryCombineQuantities(
          slot.parsed.quantity,
          slot.parsed.unit,
          parsed.quantity,
          parsed.unit
        );
        if (combined) {
          const bestName =
            slot.parsed.name.length <= parsed.name.length ? slot.parsed.name : parsed.name;
          slot.parsed = { quantity: combined.quantity, unit: combined.unit, name: bestName };
          slot.label = formatGroceryLabel(combined.quantity, combined.unit, bestName);
          slot.recipeTitle = mergeRecipeTitles(slot.recipeTitle, item.recipeTitle);
          slot.dirty = true;
          deleteIds.push(item.id);
          mergedCount += 1;
          mergedIntoExisting = true;
          break;
        }
      }
    }

    if (!mergedIntoExisting) {
      kept.push({
        sourceItem: item,
        parsed,
        key,
        label: item.label,
        recipeTitle: item.recipeTitle,
        dirty: false,
      });
    }
  }

  return {
    updates: kept
      .filter((k) => k.dirty)
      .map((k) => ({
        item: k.sourceItem,
        nextLabel: k.label,
        nextRecipeTitle: k.recipeTitle,
      })),
    deleteIds,
    mergedCount,
  };
}

export function countCombinableDuplicates(uncheckedItems: GroceryItem[]): number {
  return consolidateGroceryList(uncheckedItems).mergedCount;
}

export interface StarterGroceryDef {
  id: string;
  quantity: string;
  unit: string;
  name: string;
  recipeTitle: string;
}

export const STARTER_GROCERY_ITEMS: StarterGroceryDef[] = [
  { id: 'starter-gro-potatoes', quantity: '1', unit: 'kg', name: 'potatoes', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-onions', quantity: '1', unit: 'kg', name: 'onions', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-tomatoes', quantity: '500', unit: 'g', name: 'tomatoes', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-carrots', quantity: '500', unit: 'g', name: 'carrots', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-cabbage', quantity: '1', unit: 'head', name: 'cabbage', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-capsicum', quantity: '3', unit: 'pcs', name: 'capsicum', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-green-chillies', quantity: '100', unit: 'g', name: 'green chillies', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-coriander', quantity: '1', unit: 'bunch', name: 'fresh coriander', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-garlic', quantity: '1', unit: 'bulb', name: 'garlic', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-ginger', quantity: '100', unit: 'g', name: 'ginger', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-oil', quantity: '1', unit: 'bottle', name: 'cooking oil', recipeTitle: 'Kitchen staple' },
  { id: 'starter-gro-spices', quantity: '1', unit: 'pack', name: 'mixed spices (turmeric, cumin, chili, garam masala)', recipeTitle: 'Kitchen staple' },
];

export function buildGuestStarterGroceries(): GroceryItem[] {
  const now = Date.now();
  return STARTER_GROCERY_ITEMS.map((item, idx) => ({
    id: item.id,
    ownerId: 'local',
    label: formatGroceryLabel(item.quantity, item.unit, item.name),
    recipeTitle: item.recipeTitle,
    checked: false,
    createdAt: now - idx * 1000,
    updatedAt: now - idx * 1000,
  }));
}

const PANTRY_SYNONYMS: Record<string, string[]> = {
  potato: ['aloo'],
  'potato curry': ['aloo sabzi', 'aloo', 'sabzi'],
  aloo: ['potato'],
  lentil: ['daal', 'dal'],
  lentils: ['daal', 'dal'],
  daal: ['lentil', 'lentils', 'dal'],
  dal: ['lentil', 'lentils', 'daal'],
  chilli: ['chili', 'chile', 'chillies', 'chilies'],
  chili: ['chilli', 'chile', 'chillies', 'chilies'],
  coriander: ['cilantro'],
  cilantro: ['coriander'],
  capsicum: ['bell pepper', 'bell peppers'],
  'bell pepper': ['capsicum'],
  keema: ['mince', 'minced'],
  mince: ['keema'],
  noodle: ['chowmein', 'noodles'],
  noodles: ['chowmein', 'noodle'],
  chowmein: ['chowein', 'noodles', 'noodle'],
  chowein: ['chowmein', 'noodles', 'noodle'],
  pasta: ['penne', 'spaghetti'],
  palak: ['spinach', 'palakh'],
  palakh: ['palak', 'spinach'],
  spinach: ['palak'],
  khichdi: ['khichri', 'khidchdi'],
  khidchdi: ['khichdi', 'khichri'],
  khichri: ['khichdi'],
  pulao: ['pulav', 'pilaf'],
  pulav: ['pulao', 'pilaf'],
  pilaf: ['pulao', 'pulav'],
};

export function parsePantryTerms(raw: string): string[] {
  const parts = raw
    .split(/[,;\n]+|\s+and\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const terms: string[] = [];
  for (const part of parts) {
    const key = normalizeIngredientKey(part) || part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      terms.push(part);
    }
  }
  return terms;
}

export function matchRecipeIngredients(
  recipe: {
    title: string;
    subtitle: string;
    category: string;
    source?: string;
    ingredients: { name: string }[];
  },
  rawTerms: string[]
): { matchedTerms: string[]; score: number } {
  if (rawTerms.length === 0) {
    return { matchedTerms: [], score: 0 };
  }

  const rawHaystack = [
    recipe.title,
    recipe.subtitle,
    recipe.category,
    recipe.source || '',
    ...recipe.ingredients.map((i) => i.name),
  ]
    .join(' ')
    .toLowerCase();

  const normalizedHaystack = [
    normalizeIngredientKey(recipe.title),
    normalizeIngredientKey(recipe.subtitle),
    ...recipe.ingredients.map((i) => normalizeIngredientKey(i.name)),
  ].join(' ');

  const matchedTerms: string[] = [];
  for (const term of rawTerms) {
    const lower = term.trim().toLowerCase();
    if (!lower) continue;
    const norm = normalizeIngredientKey(term);
    const candidates = new Set<string>([lower]);
    if (norm) candidates.add(norm);
    for (const syn of PANTRY_SYNONYMS[lower] || []) candidates.add(syn);
    if (norm) {
      for (const syn of PANTRY_SYNONYMS[norm] || []) candidates.add(syn);
    }

    // Word-level synonym fallback for multi-word queries (e.g. "palakh paneer", "masala khidchdi")
    const words = lower.split(/\s+/).filter(Boolean);
    if (words.length > 1) {
      const replaced = words.map((w) => {
        const synList = PANTRY_SYNONYMS[w];
        return synList?.[0] || w;
      });
      candidates.add(replaced.join(' '));
    }

    const hit = Array.from(candidates).some(
      (cand) =>
        cand &&
        (rawHaystack.includes(cand) || normalizedHaystack.includes(cand))
    );
    const allWordsHit =
      !hit &&
      words.length > 1 &&
      words.every((w) => {
        const wNorm = normalizeIngredientKey(w) || w;
        const wSyns = PANTRY_SYNONYMS[w] || [];
        return [w, wNorm, ...wSyns].some(
          (cand) => cand && (rawHaystack.includes(cand) || normalizedHaystack.includes(cand))
        );
      });
    if (hit || allWordsHit) {
      matchedTerms.push(term);
    }
  }

  return { matchedTerms, score: matchedTerms.length };
}

export interface RecipeIngredientAnalysis {
  matchedTerms: string[];
  matchedIngredientIndexes: number[];
  missingIngredientIndexes: number[];
  score: number;
  matchPercent: number;
}

function buildTermCandidates(term: string): string[] {
  const lower = term.trim().toLowerCase();
  if (!lower) return [];
  const norm = normalizeIngredientKey(term);
  const candidates = new Set<string>([lower]);
  if (norm) candidates.add(norm);
  for (const syn of PANTRY_SYNONYMS[lower] || []) candidates.add(syn);
  if (norm) {
    for (const syn of PANTRY_SYNONYMS[norm] || []) candidates.add(syn);
  }
  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    const replaced = words.map((w) => PANTRY_SYNONYMS[w]?.[0] || w);
    candidates.add(replaced.join(' '));
  }
  return Array.from(candidates).filter(Boolean);
}

export function analyzeRecipeIngredients(
  recipe: {
    title: string;
    subtitle: string;
    category: string;
    source?: string;
    ingredients: { name: string }[];
  },
  rawTerms: string[]
): RecipeIngredientAnalysis {
  if (rawTerms.length === 0) {
    return {
      matchedTerms: [],
      matchedIngredientIndexes: [],
      missingIngredientIndexes: [],
      score: 0,
      matchPercent: 0,
    };
  }

  const termCandidatePairs = rawTerms
    .map((term) => ({ term, candidates: buildTermCandidates(term) }))
    .filter((p) => p.candidates.length > 0);

  const matchedIngredientIndexes: number[] = [];
  const missingIngredientIndexes: number[] = [];

  recipe.ingredients.forEach((ing, idx) => {
    const rawName = ing.name.toLowerCase();
    const normName = normalizeIngredientKey(ing.name);
    const hasMatch = termCandidatePairs.some(({ candidates }) =>
      candidates.some((cand) => rawName.includes(cand) || normName.includes(cand))
    );
    if (hasMatch) {
      matchedIngredientIndexes.push(idx);
    } else {
      missingIngredientIndexes.push(idx);
    }
  });

  const { matchedTerms, score } = matchRecipeIngredients(recipe, rawTerms);
  const totalIngs = recipe.ingredients.length;
  const matchPercent =
    totalIngs > 0 ? Math.round((matchedIngredientIndexes.length / totalIngs) * 100) : 0;

  return {
    matchedTerms,
    matchedIngredientIndexes,
    missingIngredientIndexes,
    score,
    matchPercent,
  };
}


