export type RecipeCategory =
  | 'Breakfast'
  | 'Lunch'
  | 'Dinner'
  | 'Snacks'
  | 'Desserts';

export type LegacyRecipeCategory =
  | 'Baking'
  | 'Supper'
  | 'Soup & Salad'
  | 'Sweet'
  | 'Drinks';

export type AnyRecipeCategory = RecipeCategory | LegacyRecipeCategory;

export type RecipeDifficulty = 'Easy' | 'Moderate' | 'Weekend';

export type CardTone = 'oat' | 'sage' | 'honey' | 'cocoa' | 'berry' | 'linen';

export type UnitSystem = 'us' | 'metric';

export type ActiveTab = 'recipes' | 'favorites' | 'notebooks' | 'planner' | 'groceries';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

export type WeekDay =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type MealPlan = Record<string, string>;

export const WEEK_DAYS: WeekDay[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const MEAL_SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
];

export interface Ingredient {
  amount: string;
  unit: string;
  name: string;
}

export interface Recipe {
  id: string;
  ownerId: string;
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
  timesCooked: number;
  createdAt?: number;
  updatedAt?: number;
  isStarter?: boolean;
}

export interface RecipeDraft {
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
}

export interface RecipeCollection {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  tone: CardTone;
  createdAt?: number;
  updatedAt?: number;
}

export interface GroceryItem {
  id: string;
  ownerId: string;
  label: string;
  recipeTitle: string;
  checked: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  unitSystem: UnitSystem;
  seededStarters: boolean;
}

export interface RecipeReview {
  id: string;
  ownerId: string;
  recipeId: string;
  rating: number;
  comment: string;
  authorName: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface ReviewSummary {
  average: number;
  count: number;
}

export interface SharedRecipe {
  shareId: string;
  ownerId: string;
  sourceRecipeId: string;
  authorName: string;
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
  createdAt?: number;
  updatedAt?: number;
  isLocalLink?: boolean;
}

export const RECIPE_CATEGORIES: RecipeCategory[] = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snacks',
  'Desserts',
];

export const RECIPE_DIFFICULTIES: RecipeDifficulty[] = [
  'Easy',
  'Moderate',
  'Weekend',
];

export function formatDifficultyLabel(difficulty: RecipeDifficulty | string): 'Easy' | 'Medium' | 'Hard' {
  if (difficulty === 'Weekend' || difficulty === 'Hard') return 'Hard';
  if (difficulty === 'Moderate' || difficulty === 'Medium') return 'Medium';
  return 'Easy';
}

export const CATEGORY_COLORS: Record<RecipeCategory, string> = {
  Breakfast: '#C48450',
  Lunch: '#6A7B68',
  Dinner: '#5C4030',
  Snacks: '#D4A86A',
  Desserts: '#8C4E2E',
};

export function normalizeCategory(raw: string): RecipeCategory {
  switch (raw) {
    case 'Breakfast':
    case 'Baking':
      return 'Breakfast';
    case 'Lunch':
    case 'Soup & Salad':
      return 'Lunch';
    case 'Dinner':
    case 'Supper':
      return 'Dinner';
    case 'Snacks':
    case 'Drinks':
      return 'Snacks';
    case 'Desserts':
    case 'Sweet':
      return 'Desserts';
    default:
      return 'Dinner';
  }
}

export const CARD_TONES: { id: CardTone; label: string; bg: string; text: string; border: string; swatch: string }[] = [
  { id: 'oat', label: 'Warm Beige', bg: 'bg-[#F0E6D8]', text: 'text-[#3A2C21]', border: 'border-[#DFD1BC]', swatch: '#E6D6BF' },
  { id: 'sage', label: 'Cafe Sage', bg: 'bg-[#E7ECE5]', text: 'text-[#2D3B2F]', border: 'border-[#CFD9CC]', swatch: '#C9D5C6' },
  { id: 'honey', label: 'Caramel Milk', bg: 'bg-[#F3E5D0]', text: 'text-[#4B321B]', border: 'border-[#E0C7A5]', swatch: '#DFBF96' },
  { id: 'cocoa', label: 'Roasted Coffee', bg: 'bg-[#E8DDD3]', text: 'text-[#33231B]', border: 'border-[#D1C0B0]', swatch: '#C4AC98' },
  { id: 'berry', label: 'Spiced Fig', bg: 'bg-[#EFE3E0]', text: 'text-[#462B27]', border: 'border-[#DEC7C1]', swatch: '#D6B6AF' },
  { id: 'linen', label: 'Cream Linen', bg: 'bg-[#F4F0E8]', text: 'text-[#362E27]', border: 'border-[#E1D8CA]', swatch: '#DFD6C7' },
];
