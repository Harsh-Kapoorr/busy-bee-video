import { test, expect } from '@playwright/test';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';

const FIXTURE = join(process.cwd(), 'tests', 'fixtures', 'sample_1080p_h264.mp4');

test.describe('Offline Airplane-Mode PWA Verification', () => {
  test('loads, reloads, and compresses video completely offline after SW activation', async ({
    page,
    context,
  }) => {
    await page.goto('/compress-video', { waitUntil: 'networkidle' });

    // Wait for Service Worker to register and activate
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    // Warm the lazy worker + codec chunks once while online so SW caches them
    await page.getByTestId('file-input').setInputFiles(FIXTURE);
    await expect(page.getByTestId('run-export-btn')).toBeEnabled();

    // Switch browser context to true Offline / Airplane Mode
    await context.setOffline(true);

    // Reload page completely offline
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('studio-dropzone')).toBeVisible();

    // Load video and compress to 2 MB while 100% offline
    await page.getByTestId('file-input').setInputFiles(FIXTURE);
    await expect(page.getByTestId('run-export-btn')).toBeEnabled();
    await page.getByTestId('compress-target-mb-input').fill('2');
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 45_000 });

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const download = await downloadPromise;
    const outPath = await download.path();
    expect(outPath).toBeTruthy();

    const outBuf = await readFile(outPath!);
    expect(outBuf.byteLength).toBeGreaterThan(10_000);
    expect(outBuf.byteLength).toBeLessThanOrEqual(2.2 * 1024 * 1024);

    // Verify valid ISO BMFF MP4 signature ('ftyp')
    expect(outBuf.subarray(4, 8).toString('ascii')).toBe('ftyp');

    await context.setOffline(false);
  });
});
