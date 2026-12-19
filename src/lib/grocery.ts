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

  // Match leading quantity (integer, decimal, simple fraction, mixed fraction, or unicode fraction)
  const qtyMatch = trimmed.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛])\s+(.+)$/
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
