import { test, expect } from '@playwright/test';

test.describe('Full-funnel ToFu / MoFu / BoFu pSEO verification', () => {
  test('homepage exposes visible ToFu and MoFu resource hubs', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByText('Video Engineering Library')).toBeVisible();
    await expect(page.getByRole('link', { name: /Video Calculators/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Platform Video Specs/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Format & Codec Guides/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Tool Comparisons/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Troubleshooting Guides/i })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('ToFu interactive bitrate calculator updates live and links to BoFu', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/calculators/video-bitrate-calculator/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: /Target-MB Video Bitrate Calculator/i })).toBeVisible();

    // Default target is 10 MB; click WhatsApp (16 MB) preset and verify readout updates
    await page.getByRole('button', { name: 'WhatsApp (16 MB)' }).click();
    await expect(page.getByText('16 MB', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Compress Locally/i })).toBeVisible();

    const jsonLdCount = await page.locator('script[type="application/ld+json"]').count();
    expect(jsonLdCount).toBeGreaterThanOrEqual(3);
    expect(errors).toEqual([]);
  });

  test('ToFu guide, MoFu spec, MoFu vs comparison, MoFu format, and upgraded BoFu tool render cleanly', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const routes: { path: string; heading: RegExp; expectedText: string }[] = [
      {
        path: '/guides/discord-file-too-large-without-nitro/',
        heading: /Fix Discord/i,
        expectedText: 'Recommended Tool',
      },
      {
        path: '/specs/discord-video-limits/',
        heading: /Discord Video Upload Limits/i,
        expectedText: 'Verified 2026-12-03',
      },
      {
        path: '/vs/busy-bee-vs-clideo/',
        heading: /Busy Bee Video vs\. Clideo/i,
        expectedText: 'Side-by-Side Comparison',
      },
      {
        path: '/compare/mov-vs-mp4/',
        heading: /MOV vs\. MP4/i,
        expectedText: 'Side-by-Side Comparison',
      },
      {
        path: '/compress-video-for-github/',
        heading: /Compress Video for GitHub PR/i,
        expectedText: 'Worked Example',
      },
    ];

    for (const r of routes) {
      const resp = await page.goto(r.path, { waitUntil: 'networkidle' });
      expect(resp?.status(), `Unexpected status on ${r.path}`).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: r.heading })).toBeVisible();
      await expect(page.getByText(r.expectedText).first()).toBeVisible();
    }

    expect(errors).toEqual([]);
  });
});
