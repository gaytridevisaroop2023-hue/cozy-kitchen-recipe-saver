# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> Cupboard & Crumb end-to-end flows >> authentication modal supports sign in, create account, reset validation, and Escape close
- Location: e2e/app.spec.ts:9:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('dialog', { name: 'Welcome back' }).getByRole('heading', { name: 'Create your recipe box' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('dialog', { name: 'Welcome back' }).getByRole('heading', { name: 'Create your recipe box' }) with timeout 5000ms
  - waiting for getByRole('dialog', { name: 'Welcome back' }).getByRole('heading', { name: 'Create your recipe box' })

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
- dialog "Create your recipe box":
  - text: Cupboard & Crumb
  - heading "Create your recipe box" [level=2]
  - button "Close sign in dialog"
  - tablist "Account mode":
    - tab "Sign in"
    - tab "Create account" [selected]
  - button "Continue with Google"
  - text: or with email Your name
  - textbox "Your name":
    - /placeholder: e.g., Maya
  - text: Email address
  - textbox "Email address" [required]:
    - /placeholder: you@example.com
    - text: cook@example.com
  - text: Password
  - textbox "Password" [required]:
    - /placeholder: At least 6 characters
    - text: "123"
  - button "Show password"
  - text: Confirm password
  - textbox "Confirm password" [required]:
    - /placeholder: Re-enter your password
  - button "Create account"
  - text: Prefer to look around first?
  - button "Continue as guest"
```

# Test source

```ts
  1   | import { test, expect, type Page } from '@playwright/test';
  2   | 
  3   | async function openNavTab(page: Page, label: string) {
  4   |   const nav = page.locator('nav[aria-label="Primary navigation"]');
  5   |   await nav.getByRole('button', { name: new RegExp(`^${label}`) }).click();
  6   | }
  7   | 
  8   | test.describe('Cupboard & Crumb end-to-end flows', () => {
  9   |   test('authentication modal supports sign in, create account, reset validation, and Escape close', async ({
  10  |     page,
  11  |   }) => {
  12  |     await page.goto('/');
  13  | 
  14  |     await page.getByRole('button', { name: 'Sign in to sync' }).click();
  15  |     const dialog = page.getByRole('dialog', { name: 'Welcome back' });
  16  |     await expect(dialog).toBeVisible();
  17  | 
  18  |     // Sign in validation
  19  |     await dialog.locator('#auth-email').fill('not-an-email');
  20  |     await dialog.locator('form button[type="submit"]').click();
  21  |     await expect(dialog.getByRole('alert')).toHaveText('Please enter a valid email address.');
  22  | 
  23  |     await dialog.locator('#auth-email').fill('cook@example.com');
  24  |     await dialog.locator('#auth-password').fill('123');
  25  |     await dialog.locator('form button[type="submit"]').click();
  26  |     await expect(dialog.getByRole('alert')).toHaveText(
  27  |       'Please enter a password with at least 6 characters.'
  28  |     );
  29  | 
  30  |     // Switch to Create account tab and validate signup rules
  31  |     await dialog.getByRole('tab', { name: 'Create account' }).click();
> 32  |     await expect(dialog.getByRole('heading', { name: 'Create your recipe box' })).toBeVisible();
      |                                                                                   ^ Error: expect(locator).toBeVisible() failed
  33  | 
  34  |     await dialog.locator('#auth-password').fill('secret123');
  35  |     await dialog.locator('#auth-confirm').fill('different123');
  36  |     await dialog.locator('form button[type="submit"]').click();
  37  |     await expect(dialog.getByRole('alert')).toHaveText(
  38  |       'Please tell us what name to show in your recipe box.'
  39  |     );
  40  | 
  41  |     await dialog.locator('#auth-name').fill('Maya');
  42  |     await dialog.locator('form button[type="submit"]').click();
  43  |     await expect(dialog.getByRole('alert')).toHaveText(
  44  |       'Those passwords do not match. Please double-check them.'
  45  |     );
  46  | 
  47  |     // Switch to Sign in -> Forgot password -> Reset validation
  48  |     await dialog.getByRole('tab', { name: 'Sign in' }).click();
  49  |     await dialog.getByRole('button', { name: 'Forgot password?' }).click();
  50  |     await expect(dialog.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  51  |     await dialog.locator('#auth-email').fill('bad');
  52  |     await dialog.locator('form button[type="submit"]').click();
  53  |     await expect(dialog.getByRole('alert')).toHaveText('Please enter a valid email address.');
  54  | 
  55  |     // Keyboard Escape closes modal cleanly
  56  |     await page.keyboard.press('Escape');
  57  |     await expect(dialog).toBeHidden();
  58  |   });
  59  | 
  60  |   test('live Firebase email/password login works when credentials are supplied', async ({ page }) => {
  61  |     const email = process.env.E2E_TEST_EMAIL;
  62  |     const password = process.env.E2E_TEST_PASSWORD;
  63  |     test.skip(
  64  |       !email || !password,
  65  |       'Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run live Firebase Auth roundtrip.'
  66  |     );
  67  | 
  68  |     await page.goto('/');
  69  |     await page.getByRole('button', { name: 'Sign in to sync' }).click();
  70  |     const dialog = page.getByRole('dialog');
  71  |     await dialog.locator('#auth-email').fill(email!);
  72  |     await dialog.locator('#auth-password').fill(password!);
  73  |     await dialog.locator('form button[type="submit"]').click();
  74  |     await expect(dialog).toBeHidden({ timeout: 15_000 });
  75  |     await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  76  |   });
  77  | 
  78  |   test('recipe CRUD, deep-link reload, nutrition estimate, cooking mode, and delete', async ({
  79  |     page,
  80  |   }) => {
  81  |     await page.goto('/');
  82  | 
  83  |     // Create a new recipe
  84  |     await page.getByRole('button', { name: 'Add Recipe' }).click();
  85  |     const editor = page.getByRole('dialog');
  86  |     await expect(editor).toBeVisible();
  87  | 
  88  |     // Validation error when title is empty
  89  |     await editor.getByRole('button', { name: 'Save recipe' }).click();
  90  |     await expect(editor.getByRole('alert')).toBeVisible();
  91  | 
  92  |     await editor.locator('#rc-title').fill('Cardamom Oat Pancakes');
  93  |     await editor.locator('#rc-subtitle').fill('Warm spiced griddle cakes for Sunday mornings.');
  94  |     await editor.locator('#rc-category').selectOption('Breakfast');
  95  |     await editor.locator('#rc-prep').fill('10');
  96  |     await editor.locator('#rc-cook').fill('15');
  97  |     await editor.locator('#rc-servings').fill('2');
  98  |     await editor.getByLabel('Ingredient 1 amount').fill('1');
  99  |     await editor.getByLabel('Ingredient 1 unit').fill('cup');
  100 |     await editor.getByLabel('Ingredient 1 name').fill('rolled oats');
  101 |     await editor.getByRole('button', { name: 'Add ingredient' }).click();
  102 |     await editor.getByLabel('Ingredient 2 amount').fill('1');
  103 |     await editor.getByLabel('Ingredient 2 unit').fill('cup');
  104 |     await editor.getByLabel('Ingredient 2 name').fill('milk');
  105 |     await editor.getByPlaceholder('Describe step 1...').fill('Whisk batter until smooth.');
  106 |     await editor.getByRole('button', { name: 'Add step' }).click();
  107 |     await editor.getByPlaceholder('Describe step 2...').fill('Cook on a lightly oiled skillet.');
  108 | 
  109 |     await editor.getByRole('button', { name: 'Save recipe' }).click();
  110 |     await expect(editor).toBeHidden();
  111 | 
  112 |     // Open the created recipe and verify reload persistence
  113 |     await page.getByRole('heading', { name: 'Cardamom Oat Pancakes' }).first().click();
  114 |     await expect(page.getByRole('heading', { level: 1, name: 'Cardamom Oat Pancakes' })).toBeVisible();
  115 |     await expect(page.getByText(/Estimated nutrition/i)).toBeVisible();
  116 | 
  117 |     // Reload deep-link
  118 |     await page.reload();
  119 |     await expect(page.getByRole('heading', { level: 1, name: 'Cardamom Oat Pancakes' })).toBeVisible();
  120 | 
  121 |     // Update kitchen notes inline
  122 |     await page.getByRole('button', { name: 'Add a note' }).click();
  123 |     await page.getByLabel('Kitchen notes').fill('Top with toasted walnuts and honey.');
  124 |     await page.getByRole('button', { name: 'Save note' }).click();
  125 |     await expect(page.getByText('Top with toasted walnuts and honey.')).toBeVisible();
  126 | 
  127 |     // Open Cooking Mode and exit with Escape
  128 |     await page.getByRole('button', { name: 'Start Cooking Mode' }).click();
  129 |     await expect(page.getByRole('dialog')).toBeVisible();
  130 |     await expect(page.getByText('Whisk batter until smooth.')).toBeVisible();
  131 |     await page.keyboard.press('Escape');
  132 |     await expect(page.getByRole('dialog')).toBeHidden();
```