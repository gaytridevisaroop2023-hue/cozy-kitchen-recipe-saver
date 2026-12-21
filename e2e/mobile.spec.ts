import { test, expect } from '@playwright/test';

const TABS = ['Recipes', 'Favourites', 'Shelves', 'Meal Plan', 'Market List'] as const;

test.describe('Mobile layout and navigation', () => {
  test('renders cleanly with zero horizontal overflow across all primary views', async ({ page }) => {
    await page.goto('/');
    const mobileNav = page.locator('nav[aria-label="Mobile navigation"]');
    await expect(mobileNav).toBeVisible();

    for (const label of TABS) {
      await mobileNav.getByRole('button', { name: new RegExp(`^${label}`) }).click();
      await page.waitForTimeout(150);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow detected on mobile "${label}" view`
      ).toBeLessThanOrEqual(overflow.clientWidth + 1);
    }

    // Verify Recipe Detail spread and Cooking Mode modal on mobile too
    await mobileNav.getByRole('button', { name: /^Recipes/ }).click();
    await page.getByRole('button', { name: /^Open recipe:/ }).first().click();
    await page.waitForTimeout(200);
    const detailOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(
      detailOverflow.scrollWidth,
      'Horizontal overflow detected on mobile Recipe Detail view'
    ).toBeLessThanOrEqual(detailOverflow.clientWidth + 1);

    await page.getByRole('button', { name: 'Start Cooking Mode' }).click();
    const cookingDialog = page.getByRole('dialog');
    await expect(cookingDialog).toBeVisible();
    await page.waitForTimeout(150);
    const cookingOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(
      cookingOverflow.scrollWidth,
      'Horizontal overflow detected on mobile Cooking Mode modal'
    ).toBeLessThanOrEqual(cookingOverflow.clientWidth + 1);
    await page.keyboard.press('Escape');
    await expect(cookingDialog).toBeHidden();
  });
});
