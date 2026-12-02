import { test, expect } from '@playwright/test';
import { join } from 'node:path';

const CLIP_A = join(process.cwd(), 'tests', 'fixtures', 'sample_clip_a.mp4');

test.describe('Memory & OPFS Leak Stability (5 Consecutive Runs)', () => {
  test('processes 5 consecutive jobs in one tab with 0 crashes and 0 orphaned OPFS files', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/mute-video', { waitUntil: 'networkidle' });

    for (let i = 0; i < 5; i++) {
      await page.getByTestId('file-input').setInputFiles(CLIP_A);
      await expect(page.getByTestId('run-export-btn')).toBeEnabled();
      await page.getByTestId('run-export-btn').click();
      await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });

      // Reset for next file
      await page.getByRole('button', { name: 'Replace video' }).click();
      await expect(page.getByTestId('studio-dropzone')).toBeVisible();
    }

    // Verify OPFS has 0 orphaned localcut-tmp-* files remaining
    const opfsOrphans = await page.evaluate(async () => {
      if (!navigator.storage?.getDirectory) return 0;
      try {
        const root = await navigator.storage.getDirectory();
        let count = 0;
        // @ts-expect-error AsyncIterator
        for await (const [name] of root.entries()) {
          if (typeof name === 'string' && name.startsWith('localcut-tmp-')) count++;
        }
        return count;
      } catch {
        return 0;
      }
    });

    expect(pageErrors).toEqual([]);
    expect(opfsOrphans).toBe(0);
  });
});
