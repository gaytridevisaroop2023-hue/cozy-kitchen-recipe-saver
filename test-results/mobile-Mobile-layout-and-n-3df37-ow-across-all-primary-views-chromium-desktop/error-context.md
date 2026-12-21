# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mobile.spec.ts >> Mobile layout and navigation >> renders cleanly with zero horizontal overflow across all primary views
- Location: e2e/mobile.spec.ts:6:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('nav[aria-label="Mobile navigation"]')
Expected: visible
Received: hidden
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" locator('nav[aria-label="Mobile navigation"]') with timeout 5000ms
  - waiting for locator('nav[aria-label="Mobile navigation"]')
    11 × locator resolved to <nav aria-label="Mobile navigation" class="lg:hidden border-t border-walnut-line/65 px-3.5 sm:px-6 flex items-center sm:justify-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar h-11 text-[13px] font-medium w-full">…</nav>
       - unexpected value "hidden"

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- banner:
  - button "Cupboard & Crumb"
  - navigation "Primary navigation":
    - button "Recipes"
    - button "Favourites3"
    - button "Shelves"
    - button "Meal Plan"
    - button "Market List12"
  - button "Add Recipe"
- main:
  - text: Good afternoon. All changes stay saved in this browser—sign in to sync everywhere.
  - button "Sign in to sync"
  - text: From your pantry to the table
  - heading "Turn Your Kitchen Ingredients Into Delicious Meals." [level=1]
  - paragraph: Discover cozy, homemade recipes using the ingredients you already have—then save favourites, adjust servings, plan your week, and keep your market list organized.
  - search "Search recipes by ingredients":
    - searchbox "What ingredients do you have?"
    - button "Find Recipes"
  - text: "Try:"
  - button "potatoes, tomatoes"
  - button "chicken, garlic"
  - button "rice, carrots"
  - button "pasta"
  - button "Write a recipe"
  - text: In the mood for
  - button "Something quick"
  - button "Warm breakfast"
  - button "Sweet dessert"
  - img "Warm sunlit wooden cafe table with sourdough toast, oat latte, figs, and a handwritten recipe card"
  - region "Kitchen overview":
    - button "Total recipes 18 Saved in your box"
    - button "Favourites 3 Go-to home favourites"
    - button "Meal plan 0 Plan your week ahead"
    - button "Market list 12 Items left to pick up"
    - text: Recently added
    - button "Aloo Sabzi Aloo Sabzi":
      - img "Aloo Sabzi"
      - text: Aloo Sabzi
    - button "Chicken Karahi Chicken Karahi":
      - img "Chicken Karahi"
      - text: Chicken Karahi
    - button "Chicken Chowmein Chicken Chowmein":
      - img "Chicken Chowmein"
      - text: Chicken Chowmein
  - region "Everyday dishes to start with":
    - heading "Everyday dishes to start with" [level=2]
    - paragraph: Practical homemade recipes made from familiar pantry staples—save favourites or open any dish to start cooking.
    - button "More recipes below (10)"
    - article:
      - 'button "View recipe: Aloo Sabzi"':
        - img "Aloo Sabzi"
      - button "Remove Aloo Sabzi from favourites" [pressed]
      - text: Aloo ki Sabzi · Breakfast
      - button "Aloo Sabzi":
        - heading "Aloo Sabzi" [level=3]
      - term: Cooking time
      - definition: 35 min
      - term: Difficulty
      - definition: Easy
      - term: Ingredients
      - definition: 12 ingredients
      - button "View Recipe"
    - article:
      - 'button "View recipe: Aloo Curry"':
        - img "Aloo Curry"
      - button "Save Aloo Curry to favourites"
      - text: Dinner
      - button "Aloo Curry":
        - heading "Aloo Curry" [level=3]
      - term: Cooking time
      - definition: 40 min
      - term: Difficulty
      - definition: Easy
      - term: Ingredients
      - definition: 13 ingredients
      - button "View Recipe"
    - article:
      - 'button "View recipe: Vegetable Fried Rice"':
        - img "Vegetable Fried Rice"
      - button "Save Vegetable Fried Rice to favourites"
      - text: Lunch
      - button "Vegetable Fried Rice":
        - heading "Vegetable Fried Rice" [level=3]
      - term: Cooking time
      - definition: 22 min
      - term: Difficulty
      - definition: Easy
      - term: Ingredients
      - definition: 11 ingredients
      - button "View Recipe"
    - article:
      - 'button "View recipe: Chicken Chowmein"':
        - img "Chicken Chowmein"
      - button "Save Chicken Chowmein to favourites"
      - text: Dinner
      - button "Chicken Chowmein":
        - heading "Chicken Chowmein" [level=3]
      - term: Cooking time
      - definition: 35 min
      - term: Difficulty
      - definition: Easy
      - term: Ingredients
      - definition: 12 ingredients
      - button "View Recipe"
    - article:
      - 'button "View recipe: Vegetable Pasta"':
        - img "Vegetable Pasta"
      - button "Save Vegetable Pasta to favourites"
      - text: Lunch
      - button "Vegetable Pasta":
        - heading "Vegetable Pasta" [level=3]
      - term: Cooking time
      - definition: 35 min
      - term: Difficulty
      - definition: Easy
      - term: Ingredients
      - definition: 11 ingredients
      - button "View Recipe"
    - article:
      - 'button "View recipe: Daal Chawal"':
        - img "Daal Chawal"
      - button "Save Daal Chawal to favourites"
      - text: Dinner
      - button "Daal Chawal":
        - heading "Daal Chawal" [level=3]
      - term: Cooking time
      - definition: 40 min
      - term: Difficulty
      - definition: Easy
      - term: Ingredients
      - definition: 11 ingredients
      - button "View Recipe"
    - article:
      - 'button "View recipe: Chicken Karahi"':
        - img "Chicken Karahi"
      - button "Remove Chicken Karahi from favourites" [pressed]
      - text: Dinner
      - button "Chicken Karahi":
        - heading "Chicken Karahi" [level=3]
      - term: Cooking time
      - definition: 45 min
      - term: Difficulty
      - definition: Medium
      - term: Ingredients
      - definition: 12 ingredients
      - button "View Recipe"
    - article:
      - 'button "View recipe: Vegetable Sandwiches"':
        - img "Vegetable Sandwiches"
      - button "Save Vegetable Sandwiches to favourites"
      - text: Snacks
      - button "Vegetable Sandwiches":
        - heading "Vegetable Sandwiches" [level=3]
      - term: Cooking time
      - definition: 20 min
      - term: Difficulty
      - definition: Easy
      - term: Ingredients
      - definition: 10 ingredients
      - button "View Recipe"
  - searchbox "Search by recipe name or ingredients"
  - text: 18 recipes · 3 saved Show
  - combobox "Show":
    - option "Newest first" [selected]
    - option "Oldest first"
    - option "Cooking time (quickest)"
    - option "Highest rated"
    - option "Most cooked"
    - option "Recipe name (A–Z)"
  - tablist "Filter by category":
    - tab "All" [selected]
    - tab "Breakfast"
    - tab "Lunch"
    - tab "Dinner"
    - tab "Snacks"
    - tab "Desserts"
  - group "Filter by dietary preference":
    - text: "Dietary:"
    - button "Vegetarian"
    - button "Dairy-Free"
    - button "Quick Meals"
  - heading "More from your recipe box" [level=2]
  - text: 10 more dishes
  - article:
    - 'button "Open recipe: Homemade Biryani"':
      - img "Homemade Biryani"
    - button "Remove from favourites" [pressed]
    - button "Dinner About 1 hr 15 min Homemade Biryani Layered saffron basmati rice steamed with spiced chicken masala, crispy fried onions, and fresh mint.":
      - text: Dinner About 1 hr 15 min
      - heading "Homemade Biryani" [level=3]
      - paragraph: Layered saffron basmati rice steamed with spiced chicken masala, crispy fried onions, and fresh mint.
    - button "Serves 6 · Hard· Made 4×"
    - button "Edit Homemade Biryani": Edit
  - article:
    - 'button "Open recipe: Shahi Tukray"':
      - img "Shahi Tukray"
    - button "Save to favourites"
    - button "Desserts About 45 min Shahi Tukray Crisp ghee-toasted bread triangles steeped in cardamom-saffron rabri and showered with pistachios.":
      - text: Desserts About 45 min
      - heading "Shahi Tukray" [level=3]
      - paragraph: Crisp ghee-toasted bread triangles steeped in cardamom-saffron rabri and showered with pistachios.
    - button "Serves 6 · Medium"
    - button "Edit Shahi Tukray": Edit
  - article:
    - 'button "Open recipe: Chocolate Cake"':
      - img "Chocolate Cake"
    - button "Save to favourites"
    - button "Desserts About 55 min Chocolate Cake Rich, tender cocoa sponge layered with silky dark chocolate ganache for celebrations or coffee time.":
      - text: Desserts About 55 min
      - heading "Chocolate Cake" [level=3]
      - paragraph: Rich, tender cocoa sponge layered with silky dark chocolate ganache for celebrations or coffee time.
    - button "Serves 8 · Easy"
    - button "Edit Chocolate Cake": Edit
  - article:
    - 'button "Open recipe: Mix Vegetable Curry"':
      - img "Mix Vegetable Curry"
    - button "Save to favourites"
    - button "Lunch About 40 min Mix Vegetable Curry Seasonal carrots, peas, cauliflower, and potatoes folded into a warmly spiced onion-tomato masala.":
      - text: Lunch About 40 min
      - heading "Mix Vegetable Curry" [level=3]
      - paragraph: Seasonal carrots, peas, cauliflower, and potatoes folded into a warmly spiced onion-tomato masala.
    - button "Serves 4 · Easy"
    - button "Edit Mix Vegetable Curry": Edit
  - article:
    - 'button "Open recipe: Aloo Keema"':
      - img "Aloo Keema"
    - button "Save to favourites"
    - button "Dinner About 50 min Aloo Keema Hearty spiced minced meat simmered with tender potato cubes, caramelized onions, and warm garam masala.":
      - text: Dinner About 50 min
      - heading "Aloo Keema" [level=3]
      - paragraph: Hearty spiced minced meat simmered with tender potato cubes, caramelized onions, and warm garam masala.
    - button "Serves 4 · Medium"
    - button "Edit Aloo Keema": Edit
  - article:
    - 'button "Open recipe: Chicken Sandwich"':
      - img "Chicken Sandwich"
    - button "Save to favourites"
    - button "Snacks About 25 min Chicken Sandwich Creamy shredded chicken tossed with crisp celery, black pepper, and fresh herbs on toasted bread.":
      - text: Snacks About 25 min
      - heading "Chicken Sandwich" [level=3]
      - paragraph: Creamy shredded chicken tossed with crisp celery, black pepper, and fresh herbs on toasted bread.
    - button "Serves 2 · Easy"
    - button "Edit Chicken Sandwich": Edit
  - article:
    - 'button "Open recipe: Vegetable Chowmein"':
      - img "Vegetable Chowmein"
    - button "Save to favourites"
    - button "Dinner About 30 min Vegetable Chowmein Wok-tossed egg noodles with crisp carrots, bell peppers, shredded cabbage, spring onions, and savory soy-garlic glaze.":
      - text: Dinner About 30 min
      - heading "Vegetable Chowmein" [level=3]
      - paragraph: Wok-tossed egg noodles with crisp carrots, bell peppers, shredded cabbage, spring onions, and savory soy-garlic glaze.
    - button "Serves 4 · Easy"
    - button "Edit Vegetable Chowmein": Edit
  - article:
    - 'button "Open recipe: Palak Paneer"':
      - img "Palak Paneer"
    - button "Save to favourites"
    - button "Dinner About 40 min Palak Paneer Velvety emerald spinach gravy simmered with warm spices, garlic, ginger, and golden pan-seared paneer cubes.":
      - text: Dinner About 40 min
      - heading "Palak Paneer" [level=3]
      - paragraph: Velvety emerald spinach gravy simmered with warm spices, garlic, ginger, and golden pan-seared paneer cubes.
    - button "Serves 4 · Medium"
    - button "Edit Palak Paneer": Edit
  - article:
    - 'button "Open recipe: Masala Khichdi"':
      - img "Masala Khichdi"
    - button "Save to favourites"
    - button "Lunch About 45 min Masala Khichdi One-pot spiced yellow moong dal and basmati rice with potatoes, peas, carrots, and a warm ghee-cumin tadka.":
      - text: Lunch About 45 min
      - heading "Masala Khichdi" [level=3]
      - paragraph: One-pot spiced yellow moong dal and basmati rice with potatoes, peas, carrots, and a warm ghee-cumin tadka.
    - button "Serves 4 · Easy"
    - button "Edit Masala Khichdi": Edit
  - article:
    - 'button "Open recipe: Vegetable Pulao"':
      - img "Vegetable Pulao"
    - button "Save to favourites"
    - button "Lunch About 40 min Vegetable Pulao Fragrant basmati rice steamed gently with sweet peas, carrots, potatoes, whole spices, and crispy golden onions.":
      - text: Lunch About 40 min
      - heading "Vegetable Pulao" [level=3]
      - paragraph: Fragrant basmati rice steamed gently with sweet peas, carrots, potatoes, whole spices, and crispy golden onions.
    - button "Serves 4 · Easy"
    - button "Edit Vegetable Pulao": Edit
- contentinfo: Cupboard & Crumb Made for slow mornings, warm kitchens, and well-worn recipes.
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | const TABS = ['Recipes', 'Favourites', 'Shelves', 'Meal Plan', 'Market List'] as const;
  4  | 
  5  | test.describe('Mobile layout and navigation', () => {
  6  |   test('renders cleanly with zero horizontal overflow across all primary views', async ({ page }) => {
  7  |     await page.goto('/');
  8  |     const mobileNav = page.locator('nav[aria-label="Mobile navigation"]');
> 9  |     await expect(mobileNav).toBeVisible();
     |                             ^ Error: expect(locator).toBeVisible() failed
  10 | 
  11 |     for (const label of TABS) {
  12 |       await mobileNav.getByRole('button', { name: new RegExp(`^${label}`) }).click();
  13 |       await page.waitForTimeout(150);
  14 | 
  15 |       const overflow = await page.evaluate(() => ({
  16 |         scrollWidth: document.documentElement.scrollWidth,
  17 |         clientWidth: document.documentElement.clientWidth,
  18 |       }));
  19 |       expect(
  20 |         overflow.scrollWidth,
  21 |         `Horizontal overflow detected on mobile "${label}" view`
  22 |       ).toBeLessThanOrEqual(overflow.clientWidth + 1);
  23 |     }
  24 |   });
  25 | });
  26 | 
```