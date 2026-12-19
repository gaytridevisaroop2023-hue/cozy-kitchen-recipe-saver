export type RecipeCategory =
  | 'Breakfast'
  | 'Baking'
  | 'Supper'
  | 'Soup & Salad'
  | 'Sweet'
  | 'Drinks';

export type RecipeDifficulty = 'Easy' | 'Moderate' | 'Weekend';

export type CardTone = 'oat' | 'sage' | 'honey' | 'cocoa' | 'berry' | 'linen';

export type UnitSystem = 'us' | 'metric';

export type ActiveTab = 'recipes' | 'favorites' | 'notebooks' | 'groceries';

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

export const RECIPE_CATEGORIES: RecipeCategory[] = [
  'Breakfast',
  'Baking',
  'Supper',
  'Soup & Salad',
  'Sweet',
  'Drinks',
];

export const RECIPE_DIFFICULTIES: RecipeDifficulty[] = [
  'Easy',
  'Moderate',
  'Weekend',
];

export const CARD_TONES: { id: CardTone; label: string; bg: string; text: string; border: string; swatch: string }[] = [
  { id: 'oat', label: 'Warm Oat', bg: 'bg-[#F2ECE1]', text: 'text-[#3D3127]', border: 'border-[#DFD5C5]', swatch: '#E7DEC9' },
  { id: 'sage', label: 'Cafe Sage', bg: 'bg-[#E7EDE6]', text: 'text-[#2D3C30]', border: 'border-[#CFD9CE]', swatch: '#C9D6C8' },
  { id: 'honey', label: 'Honey Toast', bg: 'bg-[#F4EBD6]', text: 'text-[#4A371E]', border: 'border-[#E3D3B2]', swatch: '#E6CFA1' },
  { id: 'cocoa', label: 'Roasted Cocoa', bg: 'bg-[#E9DFD7]', text: 'text-[#38271F]', border: 'border-[#D4C3B6]', swatch: '#C9B19F' },
  { id: 'berry', label: 'Dried Fig', bg: 'bg-[#EFE5E4]', text: 'text-[#462B2B]', border: 'border-[#DECACA]', swatch: '#D8BABA' },
  { id: 'linen', label: 'Natural Linen', bg: 'bg-[#F0EEEA]', text: 'text-[#35312C]', border: 'border-[#DDD8D0]', swatch: '#DBD6CD' },
];
