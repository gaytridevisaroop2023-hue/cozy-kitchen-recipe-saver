import type { Ingredient, Recipe } from '../types/recipe';
import { parseQuantityValue } from './grocery';

export interface NutritionProfile {
  /** Per 100 g values */
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  /** Typical weight in grams when quantity has no unit (e.g., "2 potatoes") */
  unitGrams?: number;
}

export interface NutritionEstimate {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  servings: number;
  matchedIngredients: number;
  totalIngredients: number;
  isEstimate: true;
}

// Approximate USDA-inspired nutritional profiles per 100g
const INGREDIENT_PROFILES: { pattern: RegExp; profile: NutritionProfile }[] = [
  // Oils, fats & dairy
  { pattern: /\b(olive oil|cooking oil|vegetable oil|canola oil|sunflower oil|mustard oil|oil)\b/i, profile: { kcal: 884, protein: 0, carbs: 0, fat: 100, fiber: 0, unitGrams: 14 } },
  { pattern: /\b(ghee|clarified butter)\b/i, profile: { kcal: 900, protein: 0, carbs: 0, fat: 100, fiber: 0, unitGrams: 14 } },
  { pattern: /\b(butter|margarine)\b/i, profile: { kcal: 717, protein: 0.9, carbs: 0.1, fat: 81, fiber: 0, unitGrams: 14 } },
  { pattern: /\b(heavy cream|whipping cream|double cream|malai|cream)\b/i, profile: { kcal: 340, protein: 2.1, carbs: 2.8, fat: 36, fiber: 0, unitGrams: 15 } },
  { pattern: /\b(condensed milk)\b/i, profile: { kcal: 321, protein: 7.9, carbs: 54.4, fat: 8.7, fiber: 0, unitGrams: 20 } },
  { pattern: /\b(coconut milk)\b/i, profile: { kcal: 197, protein: 2.2, carbs: 2.8, fat: 21, fiber: 0, unitGrams: 240 } },
  { pattern: /\b(almond milk|oat milk|soy milk)\b/i, profile: { kcal: 35, protein: 1.5, carbs: 3.5, fat: 1.5, fiber: 0.5, unitGrams: 240 } },
  { pattern: /\b(milk)\b/i, profile: { kcal: 61, protein: 3.2, carbs: 4.8, fat: 3.3, fiber: 0, unitGrams: 240 } },
  { pattern: /\b(yogurt|yoghurt|dahi|curd)\b/i, profile: { kcal: 61, protein: 3.5, carbs: 4.7, fat: 3.3, fiber: 0, unitGrams: 245 } },
  { pattern: /\b(paneer|cottage cheese)\b/i, profile: { kcal: 265, protein: 18.3, carbs: 1.2, fat: 20.8, fiber: 0, unitGrams: 100 } },
  { pattern: /\b(mozzarella|cheddar|parmesan|cheese)\b/i, profile: { kcal: 350, protein: 23, carbs: 2.2, fat: 28, fiber: 0, unitGrams: 30 } },
  { pattern: /\b(mayonnaise|mayo)\b/i, profile: { kcal: 680, protein: 1, carbs: 0.6, fat: 75, fiber: 0, unitGrams: 14 } },

  // Proteins
  { pattern: /\b(chicken|chicken breast|chicken thighs?)\b/i, profile: { kcal: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, unitGrams: 150 } },
  { pattern: /\b(keema|minced meat|mince|mutton|lamb|beef)\b/i, profile: { kcal: 250, protein: 26, carbs: 0, fat: 15, fiber: 0, unitGrams: 120 } },
  { pattern: /\b(fish|salmon|tuna)\b/i, profile: { kcal: 180, protein: 22, carbs: 0, fat: 10, fiber: 0, unitGrams: 140 } },
  { pattern: /\b(shrimp|prawns?)\b/i, profile: { kcal: 99, protein: 24, carbs: 0.2, fat: 0.3, fiber: 0, unitGrams: 100 } },
  { pattern: /\b(eggs?|yolk)\b/i, profile: { kcal: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0, unitGrams: 50 } },
  { pattern: /\b(tofu)\b/i, profile: { kcal: 76, protein: 8, carbs: 1.9, fat: 4.8, fiber: 0.3, unitGrams: 100 } },
  { pattern: /\b(lentils?|daal|dal|moong|masoor|chana dal|toor)\b/i, profile: { kcal: 352, protein: 24, carbs: 63, fat: 1.1, fiber: 11, unitGrams: 180 } },
  { pattern: /\b(chickpeas?|chana)\b/i, profile: { kcal: 164, protein: 8.9, carbs: 27.4, fat: 2.6, fiber: 7.6, unitGrams: 165 } },

  // Grains, pasta & breads
  { pattern: /\b(basmati rice|rice)\b/i, profile: { kcal: 360, protein: 7, carbs: 79, fat: 0.6, fiber: 1.3, unitGrams: 185 } },
  { pattern: /\b(pasta|spaghetti|penne|macaroni|fusilli)\b/i, profile: { kcal: 371, protein: 13, carbs: 75, fat: 1.5, fiber: 3.2, unitGrams: 100 } },
  { pattern: /\b(chowmein|noodles?|spaghetti noodles)\b/i, profile: { kcal: 360, protein: 12, carbs: 72, fat: 2, fiber: 2.5, unitGrams: 100 } },
  { pattern: /\b(bread|toast|bun|loaf|sourdough|brioche)\b/i, profile: { kcal: 265, protein: 9, carbs: 49, fat: 3.2, fiber: 2.7, unitGrams: 30 } },
  { pattern: /\b(all-purpose flour|bread flour|wheat flour|atta|flour|maida)\b/i, profile: { kcal: 364, protein: 10.3, carbs: 76.3, fat: 1, fiber: 2.7, unitGrams: 120 } },
  { pattern: /\b(oats?|oatmeal)\b/i, profile: { kcal: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fiber: 10.6, unitGrams: 80 } },

  // Vegetables
  { pattern: /\b(potatoes?|potato|aloo)\b/i, profile: { kcal: 77, protein: 2, carbs: 17, fat: 0.1, fiber: 2.2, unitGrams: 150 } },
  { pattern: /\b(tomatoes?|tomato|passata)\b/i, profile: { kcal: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, unitGrams: 120 } },
  { pattern: /\b(onions?|onion|shallots?)\b/i, profile: { kcal: 40, protein: 1.1, carbs: 9.3, fat: 0.1, fiber: 1.7, unitGrams: 110 } },
  { pattern: /\b(carrots?|carrot)\b/i, profile: { kcal: 41, protein: 0.9, carbs: 9.6, fat: 0.2, fiber: 2.8, unitGrams: 61 } },
  { pattern: /\b(spinach|palak)\b/i, profile: { kcal: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, unitGrams: 30 } },
  { pattern: /\b(peas?|green peas|matar)\b/i, profile: { kcal: 81, protein: 5.4, carbs: 14.5, fat: 0.4, fiber: 5.7, unitGrams: 145 } },
  { pattern: /\b(cabbage)\b/i, profile: { kcal: 25, protein: 1.3, carbs: 5.8, fat: 0.1, fiber: 2.5, unitGrams: 89 } },
  { pattern: /\b(capsicum|bell peppers?|peppers?)\b/i, profile: { kcal: 31, protein: 1, carbs: 6, fat: 0.3, fiber: 2.1, unitGrams: 120 } },
  { pattern: /\b(cauliflower|gobi|broccoli)\b/i, profile: { kcal: 27, protein: 2.1, carbs: 5, fat: 0.3, fiber: 2.2, unitGrams: 100 } },
  { pattern: /\b(mushrooms?)\b/i, profile: { kcal: 22, protein: 3.1, carbs: 3.3, fat: 0.3, fiber: 1, unitGrams: 70 } },
  { pattern: /\b(cucumber)\b/i, profile: { kcal: 15, protein: 0.7, carbs: 3.6, fat: 0.1, fiber: 0.5, unitGrams: 150 } },
  { pattern: /\b(green beans?|beans?)\b/i, profile: { kcal: 31, protein: 1.8, carbs: 7, fat: 0.2, fiber: 2.7, unitGrams: 100 } },
  { pattern: /\b(garlic)\b/i, profile: { kcal: 149, protein: 6.4, carbs: 33, fat: 0.5, fiber: 2.1, unitGrams: 3 } },
  { pattern: /\b(ginger)\b/i, profile: { kcal: 80, protein: 1.8, carbs: 18, fat: 0.8, fiber: 2, unitGrams: 10 } },
  { pattern: /\b(green chillies?|chillies?|chiles?|chili)\b/i, profile: { kcal: 40, protein: 1.9, carbs: 8.8, fat: 0.4, fiber: 1.5, unitGrams: 10 } },
  { pattern: /\b(coriander|cilantro|parsley|mint)\b/i, profile: { kcal: 23, protein: 2.1, carbs: 3.7, fat: 0.5, fiber: 2.8, unitGrams: 15 } },
  { pattern: /\b(lemons?|limes?)\b/i, profile: { kcal: 29, protein: 1.1, carbs: 9.3, fat: 0.3, fiber: 2.8, unitGrams: 58 } },

  // Sweeteners, baking, sauces & nuts
  { pattern: /\b(sugar|brown sugar|jaggery|gur)\b/i, profile: { kcal: 387, protein: 0, carbs: 100, fat: 0, fiber: 0, unitGrams: 12 } },
  { pattern: /\b(honey|maple syrup)\b/i, profile: { kcal: 304, protein: 0.3, carbs: 82, fat: 0, fiber: 0.2, unitGrams: 21 } },
  { pattern: /\b(cocoa powder|cocoa)\b/i, profile: { kcal: 228, protein: 19.6, carbs: 57.9, fat: 13.7, fiber: 33, unitGrams: 7 } },
  { pattern: /\b(chocolate)\b/i, profile: { kcal: 546, protein: 5, carbs: 61, fat: 31, fiber: 7, unitGrams: 30 } },
  { pattern: /\b(almonds?|cashews?|pistachios?|walnuts?|nuts?|peanuts?)\b/i, profile: { kcal: 580, protein: 19, carbs: 21, fat: 50, fiber: 9, unitGrams: 28 } },
  { pattern: /\b(raisins?|sultanas?|dates?)\b/i, profile: { kcal: 299, protein: 3.1, carbs: 79, fat: 0.5, fiber: 3.7, unitGrams: 30 } },
  { pattern: /\b(soy sauce)\b/i, profile: { kcal: 53, protein: 8, carbs: 4.9, fat: 0.6, fiber: 0.8, unitGrams: 16 } },
  { pattern: /\b(ketchup|tomato sauce|chili sauce|hot sauce|vinegar)\b/i, profile: { kcal: 90, protein: 1, carbs: 22, fat: 0.2, fiber: 0.3, unitGrams: 15 } },

  // Spices / water / broth (minimal calories, prevents skewing)
  { pattern: /\b(water|ice|salt|pepper|turmeric|cumin|coriander powder|garam masala|cardamom|cinnamon|cloves?|bay leaf|paprika|baking powder|baking soda|vanilla|saffron|kewra)\b/i, profile: { kcal: 20, protein: 0.5, carbs: 3, fat: 0.5, fiber: 0.5, unitGrams: 2 } },
];

const UNIT_TO_GRAMS: Record<string, number> = {
  g: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  kgs: 1000,
  kilogram: 1000,
  kilograms: 1000,
  oz: 28.35,
  ounce: 28.35,
  ounces: 28.35,
  lb: 453.59,
  lbs: 453.59,
  pound: 453.59,
  pounds: 453.59,
  ml: 1,
  l: 1000,
  liter: 1000,
  litre: 1000,
  tsp: 5,
  teaspoon: 5,
  teaspoons: 5,
  tbsp: 15,
  tablespoon: 15,
  tablespoons: 15,
  cup: 180,
  cups: 180,
  pinch: 0.5,
  clove: 3,
  cloves: 3,
  slice: 30,
  slices: 30,
  bunch: 40,
  head: 500,
  bulb: 45,
};

function findProfile(name: string): NutritionProfile | null {
  for (const entry of INGREDIENT_PROFILES) {
    if (entry.pattern.test(name)) {
      return entry.profile;
    }
  }
  return null;
}

function estimateIngredientGrams(ing: Ingredient, profile: NutritionProfile): number {
  const qty = parseQuantityValue(ing.amount) ?? 1;
  const unit = ing.unit.toLowerCase().replace(/\.$/, '').trim();

  if (unit === 'tsp' || unit === 'teaspoon' || unit === 'teaspoons') {
    return qty * (profile.kcal >= 700 ? 4.5 : 5);
  }
  if (unit === 'tbsp' || unit === 'tablespoon' || unit === 'tablespoons') {
    return qty * (profile.kcal >= 700 ? 13.5 : 15);
  }
  if (unit === 'cup' || unit === 'cups') {
    if (/oil|ghee|milk|cream|yogurt|water|broth|stock/.test(ing.name.toLowerCase())) {
      return qty * 240;
    }
    if (/flour|sugar|cocoa/.test(ing.name.toLowerCase())) {
      return qty * 125;
    }
    return qty * 180;
  }
  if (unit in UNIT_TO_GRAMS) {
    return qty * UNIT_TO_GRAMS[unit];
  }
  return qty * (profile.unitGrams ?? 60);
}

export function estimateRecipeNutrition(
  recipe: Pick<Recipe, 'ingredients' | 'servings'>,
  servingsOverride?: number
): NutritionEstimate | null {
  const totalIngredients = recipe.ingredients.length;
  if (totalIngredients === 0) return null;

  const baseServings = recipe.servings > 0 ? recipe.servings : 1;
  const displayServings =
    servingsOverride && servingsOverride > 0 ? servingsOverride : baseServings;
  const scaleFactor = displayServings / baseServings;

  let totalKcal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  let totalFiber = 0;
  let matched = 0;

  for (const ing of recipe.ingredients) {
    const profile = findProfile(ing.name);
    if (!profile) continue;
    matched += 1;
    const grams = estimateIngredientGrams(ing, profile) * scaleFactor;
    const mult = grams / 100;
    totalKcal += profile.kcal * mult;
    totalProtein += profile.protein * mult;
    totalCarbs += profile.carbs * mult;
    totalFat += profile.fat * mult;
    totalFiber += profile.fiber * mult;
  }

  if (matched === 0) return null;

  return {
    calories: Math.round(totalKcal / displayServings),
    proteinG: Math.round(totalProtein / displayServings),
    carbsG: Math.round(totalCarbs / displayServings),
    fatG: Math.round(totalFat / displayServings),
    fiberG: Math.round(totalFiber / displayServings),
    servings: displayServings,
    matchedIngredients: matched,
    totalIngredients,
    isEstimate: true,
  };
}
