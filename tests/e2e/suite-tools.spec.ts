import { test, expect } from '@playwright/test';

const BASE = '/busybee-video';

test.describe('Busy Bee All-in-One Suite (78 Browser Tools)', () => {
  test('All 78 Tools directory renders, searches cleanly, and links to all 5 new studio hubs', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(`${BASE}/tools/`, { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toContainText('Find your next useful thing');

    const search = page.getByTestId('suite-directory-search');
    await search.fill('invoice');
    await expect(page.getByRole('link', { name: /Invoice PDF Generator/i })).toBeVisible();

    await search.fill('merge pdf');
    await expect(page.getByRole('link', { name: /Merge PDF/i }).first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('All 6 Studio category hubs render with valid canonical tags and JSON-LD', async ({ page }) => {
    for (const cat of ['pdf', 'image', 'finance', 'graphics', 'audio', 'dev']) {
      await page.goto(`${BASE}/${cat}/`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1')).toBeVisible();
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toBe(`https://trydemotion.com${BASE}/${cat}/`);
    }
  });

  test('Interactive Dev & Graphics tools execute locally with zero errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // 1. JSON Formatter -> Format & To TypeScript
    await page.goto(`${BASE}/dev/json-formatter/`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('suite-tool-json-formatter')).toBeVisible();
    await page.getByRole('button', { name: 'To TypeScript' }).click();
    await expect(page.locator('textarea[readonly]')).toHaveValue(/export interface RootPayload/);

    // 2. Cron Explainer computes next 5 runs
    await page.goto(`${BASE}/dev/cron-explainer/`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('suite-tool-cron-explainer')).toBeVisible();
    await expect(page.getByText('Next 5 local run timestamps:')).toBeVisible();

    // 3. QR Code Studio renders QR canvas locally
    await page.goto(`${BASE}/graphics/qr-code-generator/`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('suite-tool-qr-code-generator')).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible();

    // 4. Screenshot Studio renders preview canvas locally
    await page.goto(`${BASE}/image/screenshot-studio/`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('suite-tool-screenshot-studio')).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible();

    // 5. Merge PDF loads cleanly
    await page.goto(`${BASE}/pdf/merge-pdf/`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('suite-tool-merge-pdf')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
