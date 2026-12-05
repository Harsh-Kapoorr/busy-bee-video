import { test, expect } from '@playwright/test';

test('directory homepage fits desktop and mobile with all categories discoverable', async ({ page }) => {
  for (const [name, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/busybee-video/', { waitUntil: 'networkidle' });
    await expect(page.locator('.directory-headline-main')).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(page.locator('.directory-headline-main')).toHaveCSS('font-weight', '600');
    await expect(page.locator('.directory-headline-accent')).toHaveCSS('font-family', /Instrument Serif/);
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'Busy Bee');
    await expect(page.locator('.category-grid a')).toHaveCount(10);
    await expect(page.locator('.directory-tool-grid .tool-discovery-card')).toHaveCount(10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `research/busybee-directory-${name}.png`, fullPage: true });
    for (const link of await page.locator('.category-grid a').all()) {
      expect(await link.getAttribute('href')).toMatch(/^\/busybee-video\/.+\/$/);
    }
  }
});
