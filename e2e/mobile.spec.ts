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
  });
});
