import type { Recipe, RecipeDraft } from '../types/recipe';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_cafe_table_1797678653971.jpg';

export interface CafePhotoOption {
  key: string;
  label: string;
  src: string;
}

export const CAFE_PHOTOS: CafePhotoOption[] = [
  {
    key: 'cinnamon_brioche',
    label: 'Cardamom Brioche',
    src: '/src/assets/images/recipe_cinnamon_brioche_1797678654385.jpg',
  },
  {
    key: 'tomato_galette',
    label: 'Tomato Galette',
    src: '/src/assets/images/recipe_tomato_galette_1797678655091.jpg',
  },
  {
    key: 'mushroom_pasta',
    label: 'Mushroom Pasta',
    src: '/src/assets/images/recipe_mushroom_pasta_1797678655660.jpg',
  },
  {
    key: 'lemon_loaf',
    label: 'Honey Lemon Loaf',
    src: '/src/assets/images/recipe_lemon_loaf_1797678655262.jpg',
  },
  {
    key: 'cafe_tiramisu',
    label: 'Espresso Tiramisu',
    src: '/src/assets/images/recipe_cafe_tiramisu_1797678656455.jpg',
  },
  {
    key: 'cafe_table',
    label: 'Morning Table',
    src: HERO_IMAGE_PATH,
  },
];

export const PHOTO_MAP: Record<string, string> = Object.fromEntries(
  CAFE_PHOTOS.map((p) => [p.key, p.src])
);

export function resolveRecipeImage(photoKey: string, photoUrl: string): string | null {
  if (photoUrl && photoUrl.startsWith('https://')) {
    return photoUrl;
  }
  if (photoKey && photoKey !== 'none' && PHOTO_MAP[photoKey]) {
    return PHOTO_MAP[photoKey];
  }
  return null;
}

export const STARTER_RECIPES: (RecipeDraft & { id: string })[] = [
  {
    id: 'starter-cardamom-brioche',
    title: 'Cardamom Cinnamon Brioche Buns',
    subtitle: 'Tender knotted morning buns glazed lightly with vanilla syrup and freshly cracked cardamom.',
    category: 'Breakfast',
    prepMinutes: 30,
    cookMinutes: 22,
    servings: 8,
    difficulty: 'Weekend',
    photoKey: 'cinnamon_brioche',
    photoUrl: '',
    cardTone: 'honey',
    ingredients: [
      { amount: '3 1/2', unit: 'cups', name: 'all-purpose flour, spooned and leveled' },
      { amount: '3/4', unit: 'cup', name: 'warm whole milk (105°F)' },
      { amount: '2 1/4', unit: 'tsp', name: 'instant yeast' },
      { amount: '1/3', unit: 'cup', name: 'granulated sugar' },
      { amount: '6', unit: 'tbsp', name: 'unsalted butter, softened' },
      { amount: '1', unit: '', name: 'large egg, room temperature' },
      { amount: '1', unit: 'tbsp', name: 'freshly crushed green cardamom seeds' },
      { amount: '2', unit: 'tsp', name: 'ground Ceylon cinnamon' },
      { amount: '1/2', unit: 'cup', name: 'dark brown sugar for filling' },
      { amount: '1/2', unit: 'tsp', name: 'fine sea salt' },
    ],
    steps: [
      'Whisk warm milk, yeast, and a pinch of sugar in a mixing bowl. Let stand 5 minutes until lightly foamy.',
      'Stir in flour, remaining sugar, salt, egg, and half the cardamom. Knead on low speed for 6 minutes until smooth.',
      'Add softened butter one tablespoon at a time, kneading until glossy and elastic. Cover and let rise 90 minutes until doubled.',
      'Roll dough into a 12×18 inch rectangle. Spread with softened butter, brown sugar, cinnamon, and crushed cardamom.',
      'Roll tightly into a log, slice into 8 generous buns, and nestle into a parchment-lined baking dish. Proof 40 minutes.',
      'Bake at 350°F for 20–22 minutes until deeply golden. Brush warm tops with simple syrup and scatter extra cardamom.',
    ],
    notes: 'For slow Sunday mornings, shape the buns Saturday evening and proof overnight in the fridge. Bring to room temperature for 30 minutes before baking.',
    source: 'Adapted from a Gothenburg bakery notebook',
    collectionId: '',
    isFavorite: true,
  },
  {
    id: 'starter-heirloom-tomato-galette',
    title: 'Heirloom Tomato & Thyme Galette',
    subtitle: 'Flaky cornmeal pastry folded around jammy summer tomatoes, tangy goat cheese, and black pepper.',
    category: 'Lunch',
    prepMinutes: 25,
    cookMinutes: 40,
    servings: 6,
    difficulty: 'Moderate',
    photoKey: 'tomato_galette',
    photoUrl: '',
    cardTone: 'sage',
    ingredients: [
      { amount: '1 1/4', unit: 'cups', name: 'all-purpose flour' },
      { amount: '1/4', unit: 'cup', name: 'fine yellow cornmeal' },
      { amount: '8', unit: 'tbsp', name: 'cold unsalted butter, cubed' },
      { amount: '1 1/2', unit: 'lbs', name: 'ripe heirloom tomatoes, thickly sliced' },
      { amount: '4', unit: 'oz', name: 'fresh goat cheese, crumbled' },
      { amount: '1', unit: 'tbsp', name: 'Dijon mustard' },
      { amount: '4', unit: 'sprigs', name: 'fresh lemon thyme' },
      { amount: '1', unit: 'tbsp', name: 'extra-virgin olive oil' },
      { amount: '1', unit: '', name: 'egg yolk beaten with 1 tsp milk' },
      { amount: '3/4', unit: 'tsp', name: 'flaky sea salt & cracked black pepper' },
    ],
    steps: [
      'Pulse flour, cornmeal, and salt with cold butter until pea-sized crumbs form. Drizzle in 4 tablespoons ice water until dough holds together; chill 30 minutes.',
      'Lay tomato slices on clean kitchen towels and sprinkle lightly with salt. Let drain 15 minutes so the crust stays crisp.',
      'Roll chilled dough on parchment into a 12-inch circle. Spread Dijon mustard over the center leaving a 2-inch border.',
      'Scatter goat cheese and half the thyme over the mustard, then shingle tomato slices in overlapping rings.',
      'Fold pastry edges up over the outer tomatoes, pleating loosely. Brush crust with egg wash and finish with black pepper.',
      'Bake at 400°F for 38–42 minutes until blistered and golden brown. Rest 10 minutes before slicing.',
    ],
    notes: 'Best served warm or at room temperature alongside bitter greens with a sharp shallot vinaigrette.',
    source: 'Late August market notebook',
    collectionId: '',
    isFavorite: true,
  },
  {
    id: 'starter-brown-butter-pasta',
    title: 'Brown Butter Chanterelle Tagliatelle',
    subtitle: 'Silky egg ribbons tossed in nutty browned butter, crispy garden sage, and aged pecorino.',
    category: 'Dinner',
    prepMinutes: 15,
    cookMinutes: 20,
    servings: 4,
    difficulty: 'Easy',
    photoKey: 'mushroom_pasta',
    photoUrl: '',
    cardTone: 'cocoa',
    ingredients: [
      { amount: '12', unit: 'oz', name: 'dried or fresh egg tagliatelle' },
      { amount: '1', unit: 'lb', name: 'chanterelle or cremini mushrooms, brushed clean' },
      { amount: '6', unit: 'tbsp', name: 'unsalted butter' },
      { amount: '12', unit: 'leaves', name: 'fresh whole sage' },
      { amount: '2', unit: 'cloves', name: 'garlic, smashed gently' },
      { amount: '3/4', unit: 'cup', name: 'finely grated pecorino Romano' },
      { amount: '1', unit: 'tsp', name: 'fresh lemon juice' },
      { amount: '1/2', unit: 'tsp', name: 'coarsely cracked black pepper' },
    ],
    steps: [
      'Bring a large pot of generously salted water to a gentle boil. Tear larger mushrooms into bite-sized ribbons.',
      'Heat a wide skillet over medium-high heat and dry-sear mushrooms 4 minutes until their edges begin to bronze.',
      'Lower heat to medium, add butter, sage leaves, and smashed garlic. Swirl steadily until the butter smells toasted and turns amber.',
      'Boil tagliatelle until just shy of al dente. Reserve 1 cup of starchy pasta water before draining.',
      'Transfer pasta straight into the brown butter skillet with a splash of pasta water. Toss vigorously over low heat while showering in pecorino.',
      'Finish off the heat with lemon juice and plenty of cracked black pepper. Plate immediately with the crisp sage leaves on top.',
    ],
    notes: 'Keep the pan slightly off the heat when adding cheese so the emulsion stays glossy instead of clumping.',
    source: 'Rainy Tuesday supper card',
    collectionId: '',
    isFavorite: false,
  },
  {
    id: 'starter-honey-lemon-loaf',
    title: 'Honey Lemon Olive Oil Loaf',
    subtitle: 'Moist everyday snacking cake steeped with citrus zest, floral honey, and a delicate glaze.',
    category: 'Snacks',
    prepMinutes: 15,
    cookMinutes: 50,
    servings: 10,
    difficulty: 'Easy',
    photoKey: 'lemon_loaf',
    photoUrl: '',
    cardTone: 'oat',
    ingredients: [
      { amount: '1 3/4', unit: 'cups', name: 'all-purpose flour' },
      { amount: '2/3', unit: 'cup', name: 'granulated sugar' },
      { amount: '1/3', unit: 'cup', name: 'wildflower honey' },
      { amount: '1/2', unit: 'cup', name: 'fruity extra-virgin olive oil' },
      { amount: '3', unit: '', name: 'large eggs, room temperature' },
      { amount: '2', unit: 'tbsp', name: 'freshly grated lemon zest' },
      { amount: '1/3', unit: 'cup', name: 'fresh lemon juice' },
      { amount: '1/2', unit: 'cup', name: 'whole milk plain yogurt' },
      { amount: '1 1/2', unit: 'tsp', name: 'baking powder' },
      { amount: '3/4', unit: 'cup', name: 'powdered sugar for glaze' },
    ],
    steps: [
      'Preheat oven to 350°F and line an 8½×4½ inch loaf pan with parchment overhang.',
      'Rub lemon zest into granulated sugar with your fingertips until fragrant and pale yellow.',
      'Whisk in olive oil, honey, eggs, yogurt, and 3 tablespoons lemon juice until smooth.',
      'Gently fold in flour, baking powder, and ½ teaspoon salt until no dry streaks remain.',
      'Bake 48–52 minutes until a toothpick emerges with a few moist crumbs. Cool 15 minutes in the pan, then lift onto a wire rack.',
      'Whisk powdered sugar with remaining lemon juice and drizzle slowly over the completely cooled loaf.',
    ],
    notes: 'Tastes even better on day two wrapped tightly in parchment on the kitchen counter.',
    source: 'Afternoon coffee box',
    collectionId: '',
    isFavorite: true,
  },
  {
    id: 'starter-espresso-tiramisu',
    title: 'Small-Batch Espresso Tiramisu',
    subtitle: 'Featherlight mascarpone cream layered over bold espresso-dipped ladyfingers and dark cocoa.',
    category: 'Desserts',
    prepMinutes: 25,
    cookMinutes: 0,
    servings: 6,
    difficulty: 'Easy',
    photoKey: 'cafe_tiramisu',
    photoUrl: '',
    cardTone: 'cocoa',
    ingredients: [
      { amount: '1', unit: 'cup', name: 'freshly brewed strong espresso, cooled' },
      { amount: '8', unit: 'oz', name: 'mascarpone cheese, lightly chilled' },
      { amount: '1', unit: 'cup', name: 'cold heavy whipping cream' },
      { amount: '1/3', unit: 'cup', name: 'granulated sugar' },
      { amount: '1', unit: 'tsp', name: 'pure vanilla extract' },
      { amount: '18', unit: '', name: 'crisp savoiardi ladyfingers' },
      { amount: '3', unit: 'tbsp', name: 'Dutch-process unsweetened cocoa powder' },
      { amount: '1', unit: 'pinch', name: 'fine sea salt' },
    ],
    steps: [
      'Pour cooled espresso into a shallow wide dish so ladyfingers fit flat for quick dipping.',
      'Whip heavy cream, sugar, vanilla, and salt until soft billowing peaks form.',
      'In a second bowl, whisk mascarpone gently for 15 seconds to loosen, then fold in whipped cream in two additions until velvety.',
      'Dip each ladyfinger into espresso for barely one second per side and arrange in a snug single layer in an 8×8 inch dish.',
      'Spread half the mascarpone cream evenly across the base. Repeat with a second layer of dipped ladyfingers and remaining cream.',
      'Chill covered for at least 4 hours (or overnight). Dust generously with dark cocoa right before serving.',
    ],
    notes: 'Adding a pinch of fine salt to the cream balances the bitterness of dark roast espresso beautifully.',
    source: 'Sunday dinner classic',
    collectionId: '',
    isFavorite: false,
  },
  {
    id: 'starter-sourdough-ricotta-toast',
    title: 'Whipped Butter & Fig Sourdough Toast',
    subtitle: 'Slow morning cafe toast topped with salted cultured butter, warm roasted figs, and thyme.',
    category: 'Breakfast',
    prepMinutes: 10,
    cookMinutes: 5,
    servings: 2,
    difficulty: 'Easy',
    photoKey: 'cafe_table',
    photoUrl: '',
    cardTone: 'linen',
    ingredients: [
      { amount: '2', unit: 'slices', name: 'thick country sourdough bread' },
      { amount: '3', unit: 'tbsp', name: 'cultured unsalted butter, softened' },
      { amount: '4', unit: '', name: 'ripe black mission figs, halved' },
      { amount: '1', unit: 'tbsp', name: 'runny raw honey' },
      { amount: '2', unit: 'sprigs', name: 'fresh thyme leaves' },
      { amount: '1/4', unit: 'tsp', name: 'flaky sea salt' },
    ],
    steps: [
      'Toast thick slices of sourdough until the crust crackles and the interior stays gently chewy.',
      'Whip softened butter briefly with a fork until airy, then swoop generously over the hot toast.',
      'Press halved figs onto the warm butter, drizzle with honey, scatter fresh thyme, and finish with flaky sea salt.',
      'Serve immediately beside a hot ceramic mug of oat latte or pour-over coffee.',
    ],
    notes: 'When figs are out of season, swap in thinly sliced Bartlett pear toasted with a pinch of cardamom.',
    source: 'Morning table ritual',
    collectionId: '',
    isFavorite: false,
  },
];

export function buildGuestStarterRecipes(): Recipe[] {
  const now = Date.now();
  return STARTER_RECIPES.map((r, index) => ({
    ...r,
    ownerId: 'guest',
    timesCooked: index === 0 ? 4 : index === 3 ? 2 : 0,
    createdAt: now - index * 86400000,
    updatedAt: now - index * 86400000,
    isStarter: true,
  }));
}
