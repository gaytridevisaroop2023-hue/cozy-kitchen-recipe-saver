import type { Recipe } from '../types/recipe';

export type DietaryFilter = 'vegetarian' | 'dairy-free' | 'quick';

export interface DietaryFilterOption {
  id: DietaryFilter;
  label: string;
  description: string;
}

export const DIETARY_FILTERS: DietaryFilterOption[] = [
  {
    id: 'vegetarian',
    label: 'Vegetarian',
    description: 'No meat, poultry, or seafood',
  },
  {
    id: 'dairy-free',
    label: 'Dairy-Free',
    description: 'No milk, butter, ghee, cream, yogurt, paneer, or cheese',
  },
  {
    id: 'quick',
    label: 'Quick Meals',
    description: 'Ready in 30 minutes or less',
  },
];

const NON_VEG_PATTERN =
  /\b(chicken|mutton|lamb|beef|pork|keema|mince|minced|turkey|duck|fish|salmon|tuna|shrimp|prawn|prawns|seafood|bacon|ham|sausage|anchovy|gelatin|meat|bone broth|chicken stock|beef stock)\b/i;

const DAIRY_PATTERN =
  /\b(milk|cream|butter|ghee|paneer|cheese|yogurt|yoghurt|curd|dahi|whey|casein|mascarpone|ricotta|parmesan|mozzarella|cheddar|khoya|mawa|condensed milk|evaporated milk|sour cream|cream cheese|buttermilk|malai|ice cream|milk chocolate)\b/i;

// Phrases that contain dairy-sounding words but are actually dairy-free
const DAIRY_FREE_EXCEPTIONS = [
  /\bcoconut milk\b/gi,
  /\balmond milk\b/gi,
  /\boat milk\b/gi,
  /\bsoy milk\b/gi,
  /\bcoconut cream\b/gi,
  /\bvegan butter\b/gi,
  /\bplant butter\b/gi,
  /\bpeanut butter\b/gi,
  /\balmond butter\b/gi,
  /\bcream of tartar\b/gi,
];

function stripDairyExceptions(text: string): string {
  let cleaned = text;
  for (const rx of DAIRY_FREE_EXCEPTIONS) {
    cleaned = cleaned.replace(rx, ' ');
  }
  return cleaned;
}

function getRecipeSearchableText(recipe: Pick<Recipe, 'title' | 'subtitle' | 'ingredients'>): string {
  return [
    recipe.title,
    recipe.subtitle,
    ...recipe.ingredients.map((i) => i.name),
  ]
    .join(' ')
    .toLowerCase();
}

export function isVegetarianRecipe(
  recipe: Pick<Recipe, 'title' | 'subtitle' | 'ingredients'>
): boolean {
  const text = getRecipeSearchableText(recipe);
  return !NON_VEG_PATTERN.test(text);
}

export function isDairyFreeRecipe(
  recipe: Pick<Recipe, 'title' | 'subtitle' | 'ingredients'>
): boolean {
  const text = stripDairyExceptions(getRecipeSearchableText(recipe));
  return !DAIRY_PATTERN.test(text);
}

export function isQuickMealRecipe(
  recipe: Pick<Recipe, 'prepMinutes' | 'cookMinutes'>
): boolean {
  const total = (recipe.prepMinutes || 0) + (recipe.cookMinutes || 0);
  return total > 0 && total <= 30;
}

export function matchesDietaryFilter(recipe: Recipe, filter: DietaryFilter): boolean {
  switch (filter) {
    case 'vegetarian':
      return isVegetarianRecipe(recipe);
    case 'dairy-free':
      return isDairyFreeRecipe(recipe);
    case 'quick':
      return isQuickMealRecipe(recipe);
    default:
      return true;
  }
}

export function matchesAllDietaryFilters(recipe: Recipe, filters: DietaryFilter[]): boolean {
  return filters.every((f) => matchesDietaryFilter(recipe, f));
}
