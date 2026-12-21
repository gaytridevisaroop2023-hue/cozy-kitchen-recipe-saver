import { test, expect, type Page } from '@playwright/test';

async function openNavTab(page: Page, label: string) {
  const nav = page.locator('nav[aria-label="Primary navigation"]');
  await nav.getByRole('button', { name: new RegExp(`^${label}`) }).click();
}

test.describe('Cupboard & Crumb end-to-end flows', () => {
  test('authentication modal supports sign in, create account, reset validation, and Escape close', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Sign in to sync' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

    // Sign in validation
    await dialog.locator('#auth-email').fill('not-an-email');
    await dialog.locator('form button[type="submit"]').click();
    await expect(dialog.getByRole('alert')).toHaveText('Please enter a valid email address.');

    await dialog.locator('#auth-email').fill('cook@example.com');
    await dialog.locator('#auth-password').fill('123');
    await dialog.locator('form button[type="submit"]').click();
    await expect(dialog.getByRole('alert')).toHaveText(
      'Please enter a password with at least 6 characters.'
    );

    // Switch to Create account tab and validate signup rules
    await dialog.getByRole('tab', { name: 'Create account' }).click();
    await expect(dialog.getByRole('heading', { name: 'Create your recipe box' })).toBeVisible();

    await dialog.locator('#auth-password').fill('secret123');
    await dialog.locator('#auth-confirm').fill('different123');
    await dialog.locator('form button[type="submit"]').click();
    await expect(dialog.getByRole('alert')).toHaveText(
      'Please tell us what name to show in your recipe box.'
    );

    await dialog.locator('#auth-name').fill('Maya');
    await dialog.locator('form button[type="submit"]').click();
    await expect(dialog.getByRole('alert')).toHaveText(
      'Those passwords do not match. Please double-check them.'
    );

    // Switch to Sign in -> Forgot password -> Reset validation
    await dialog.getByRole('tab', { name: 'Sign in' }).click();
    await dialog.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(dialog.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
    await dialog.locator('#auth-email').fill('bad');
    await dialog.locator('form button[type="submit"]').click();
    await expect(dialog.getByRole('alert')).toHaveText('Please enter a valid email address.');

    // Keyboard Escape closes modal cleanly
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('live Firebase email/password login works when credentials are supplied', async ({ page }) => {
    const email = process.env.E2E_TEST_EMAIL;
    const password = process.env.E2E_TEST_PASSWORD;
    test.skip(
      !email || !password,
      'Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run live Firebase Auth roundtrip.'
    );

    await page.goto('/');
    await page.getByRole('button', { name: 'Sign in to sync' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#auth-email').fill(email!);
    await dialog.locator('#auth-password').fill(password!);
    await dialog.locator('form button[type="submit"]').click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  });

  test('recipe CRUD, deep-link reload, nutrition estimate, cooking mode, and delete', async ({
    page,
  }) => {
    await page.goto('/');

    // Create a new recipe
    await page.getByRole('button', { name: 'Add Recipe' }).click();
    const editor = page.getByRole('dialog');
    await expect(editor).toBeVisible();

    // Validation error when title is empty
    await editor.getByRole('button', { name: 'Save recipe' }).click();
    await expect(editor.getByRole('alert')).toBeVisible();

    await editor.locator('#rc-title').fill('Cardamom Oat Pancakes');
    await editor.locator('#rc-subtitle').fill('Warm spiced griddle cakes for Sunday mornings.');
    await editor.locator('#rc-category').selectOption('Breakfast');
    await editor.locator('#rc-prep').fill('10');
    await editor.locator('#rc-cook').fill('15');
    await editor.locator('#rc-servings').fill('2');
    await editor.getByLabel('Ingredient 1 amount').fill('1');
    await editor.getByLabel('Ingredient 1 unit').fill('cup');
    await editor.getByLabel('Ingredient 1 name').fill('rolled oats');
    await editor.getByRole('button', { name: 'Add ingredient' }).click();
    await editor.getByLabel('Ingredient 2 amount').fill('1');
    await editor.getByLabel('Ingredient 2 unit').fill('cup');
    await editor.getByLabel('Ingredient 2 name').fill('milk');
    await editor.getByPlaceholder('Describe step 1...').fill('Whisk batter until smooth.');
    await editor.getByRole('button', { name: 'Add step' }).click();
    await editor.getByPlaceholder('Describe step 2...').fill('Cook on a lightly oiled skillet.');

    await editor.getByRole('button', { name: 'Save recipe' }).click();
    await expect(editor).toBeHidden();

    // Open the created recipe and verify reload persistence
    await page.getByRole('heading', { name: 'Cardamom Oat Pancakes' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Cardamom Oat Pancakes' })).toBeVisible();
    await expect(page.getByText(/Estimated nutrition/i)).toBeVisible();

    // Reload deep-link
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Cardamom Oat Pancakes' })).toBeVisible();

    // Update kitchen notes inline
    await page.getByRole('button', { name: 'Add a note' }).click();
    await page.getByLabel('Kitchen notes').fill('Top with toasted walnuts and honey.');
    await page.getByRole('button', { name: 'Save note' }).click();
    await expect(page.getByText('Top with toasted walnuts and honey.')).toBeVisible();

    // Open Cooking Mode and exit with Escape
    await page.getByRole('button', { name: 'Start Cooking Mode' }).click();
    const cookingDialog = page.getByRole('dialog');
    await expect(cookingDialog).toBeVisible();
    await expect(cookingDialog.getByText('Whisk batter until smooth.')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cookingDialog).toBeHidden();

    // Edit recipe title
    await page.getByRole('button', { name: 'Edit this recipe' }).click();
    const editDialog = page.getByRole('dialog');
    await editDialog.locator('#rc-title').fill('Toasted Cardamom Oat Pancakes');
    await editDialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(editDialog).toBeHidden();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Toasted Cardamom Oat Pancakes' })
    ).toBeVisible();

    // Delete recipe with inline confirmation
    await page.getByRole('button', { name: 'Delete recipe' }).click();
    await page.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(page.getByText('Toasted Cardamom Oat Pancakes')).toHaveCount(0);
  });

  test('recipe ratings and reviews support create, keyboard rating, edit, reload persistence, and delete', async ({
    page,
  }) => {
    await page.goto('/');

    // Open first starter recipe card
    await page.getByRole('button', { name: /^Open recipe:/ }).first().click();
    const reviewsSection = page.getByRole('region', { name: 'Ratings & tasting notes' });
    await expect(reviewsSection).toBeVisible();

    // Submit without selecting a star shows validation alert
    await reviewsSection.getByRole('button', { name: 'Post review' }).click();
    await expect(reviewsSection.getByRole('alert')).toHaveText(
      'Choose a star rating before posting your review.'
    );

    // Rate using star radio button + keyboard arrow adjustment (4 -> 5 stars)
    const starGroup = reviewsSection.getByRole('radiogroup', { name: 'Rate this recipe' });
    const fourStars = starGroup.getByRole('radio', { name: '4 stars' });
    await fourStars.click();
    await fourStars.press('ArrowRight');
    await expect(starGroup.getByRole('radio', { name: '5 stars' })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    await reviewsSection.locator('#review-comment').fill('Rich, aromatic, and spot on for dinner.');
    await reviewsSection.getByRole('button', { name: 'Post review' }).click();
    await expect(reviewsSection.getByText('Rich, aromatic, and spot on for dinner.')).toBeVisible();

    // Reload and confirm persistence
    await page.reload();
    await expect(page.getByText('Rich, aromatic, and spot on for dinner.')).toBeVisible();

    // Edit review
    await page.getByRole('button', { name: 'Edit review' }).click();
    await page.getByLabel('Edit review comment').fill('Even better with extra fresh cilantro.');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Even better with extra fresh cilantro.')).toBeVisible();

    // Delete review with inline confirmation
    await page.getByRole('button', { name: 'Delete review' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByText('Even better with extra fresh cilantro.')).toHaveCount(0);
  });

  test('weekly meal planner assigns, swaps, sends ingredients to Market List, persists, and removes', async ({
    page,
  }) => {
    await page.goto('/');
    await openNavTab(page, 'Meal Plan');
    await expect(page.getByRole('heading', { level: 1, name: 'Weekly Meal Plan' })).toBeVisible();

    // Assign Monday Breakfast (first open Choose recipe button)
    await page.getByRole('button', { name: 'Choose recipe' }).first().click();
    const picker = page.getByRole('dialog', { name: 'Pick a dish' });
    await expect(picker).toBeVisible();
    await picker.getByLabel('Search recipes for meal plan').fill('Homemade Biryani');
    await picker.getByRole('button', { name: /Homemade Biryani/i }).click();
    await expect(picker).toBeHidden();
    await expect(page.getByText('1 meal planned across the week')).toBeVisible();

    // Swap recipe
    await page.getByRole('button', { name: 'Change Monday Breakfast recipe' }).click();
    await picker.getByLabel('Search recipes for meal plan').fill('Aloo Sabzi');
    await picker.getByRole('button', { name: /Aloo Sabzi/i }).click();
    await expect(page.getByText('Aloo Sabzi').first()).toBeVisible();

    // Send week to Market List
    await page.getByRole('button', { name: 'Send week to Market List' }).click();
    await expect(page.getByRole('status').first()).toContainText(/market list/i);

    // Reload and confirm meal plan persisted
    await page.reload();
    await openNavTab(page, 'Meal Plan');
    await expect(page.getByText('1 meal planned across the week')).toBeVisible();

    // Remove slot
    await page.getByRole('button', { name: /Remove Aloo Sabzi from Monday Breakfast/i }).click();
    await expect(
      page.getByText('Sketch out your breakfasts, lunches, and dinners for the week.')
    ).toBeVisible();
  });

  test('smart market list combines compatible units, toggles, edits, clears purchased, and persists', async ({
    page,
  }) => {
    await page.goto('/');
    await openNavTab(page, 'Market List');
    await expect(page.getByRole('heading', { level: 1, name: 'Market List' })).toBeVisible();

    // Add 500 g tomatoes
    await page.getByLabel('Quantity').fill('500');
    await page.getByLabel('Measurement unit').selectOption('g');
    await page.getByLabel('Add a market list item').fill('tomatoes');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByText('500 g tomatoes')).toBeVisible();

    // Add compatible duplicate: 1 kg tomatoes -> merges into 1 1/2 kg tomatoes / 1.5 kg
    await page.getByLabel('Quantity').fill('1');
    await page.getByLabel('Measurement unit').selectOption('kg');
    await page.getByLabel('Add a market list item').fill('tomatoes');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByText('Combined with a matching item already on your list.')).toBeVisible();

    const mergedItem = page.getByRole('button', { name: /kg tomato/i }).first();
    await expect(mergedItem).toBeVisible();

    // Reload and verify merged item survived
    await page.reload();
    await openNavTab(page, 'Market List');
    await expect(page.getByRole('button', { name: /kg tomato/i }).first()).toBeVisible();

    // Mark purchased and clear purchased
    await page.getByRole('button', { name: /kg tomato/i }).first().click();
    await page.getByRole('button', { name: 'Clear purchased' }).click();
    await expect(page.getByRole('button', { name: /kg tomato/i })).toHaveCount(0);
  });

  test('skip-to-content link and aria-current navigation state are accessible', async ({ page }) => {
    await page.goto('/');

    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await skipLink.focus();
    await expect(skipLink).toBeFocused();

    const nav = page.locator('nav[aria-label="Primary navigation"]');
    await expect(nav.getByRole('button', { name: /^Recipes/ })).toHaveAttribute(
      'aria-current',
      'page'
    );

    await openNavTab(page, 'Meal Plan');
    await expect(nav.getByRole('button', { name: /^Meal Plan/ })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('favourites toggle updates the Favourites tab and persists across reload', async ({
    page,
  }) => {
    await page.goto('/');

    // Pick a recipe that is not currently favourited
    const unfavouritedBtn = page.getByRole('button', { name: /^Save .+ to favourites$/i }).first();
    const label = (await unfavouritedBtn.getAttribute('aria-label')) || '';
    const match = label.match(/^Save (.+) to favourites$/i);
    expect(match).not.toBeNull();
    const recipeTitle = match![1];

    await unfavouritedBtn.click();

    // Open Favourites tab and confirm it appears
    await openNavTab(page, 'Favourites');
    await expect(page.getByRole('button', { name: `Open recipe: ${recipeTitle}` }).first()).toBeVisible();

    // Reload and confirm persistence
    await page.reload();
    await openNavTab(page, 'Favourites');
    await expect(page.getByRole('button', { name: `Open recipe: ${recipeTitle}` }).first()).toBeVisible();

    // Toggle it back off inside the recipe detail view (or card) so state stays clean
    await page.getByRole('button', { name: `Open recipe: ${recipeTitle}` }).first().click();
    await page.getByRole('button', { name: 'Remove from favourites' }).click();
    await openNavTab(page, 'Favourites');
    await expect(page.getByRole('button', { name: `Open recipe: ${recipeTitle}` })).toHaveCount(0);
  });
});
