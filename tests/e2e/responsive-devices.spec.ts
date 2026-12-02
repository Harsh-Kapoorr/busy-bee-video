import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'iPhone SE', width: 375, height: 667, isMobile: true },
  { name: 'iPhone 15', width: 390, height: 844, isMobile: true },
  { name: 'iPad Air Portrait', width: 820, height: 1180, isMobile: false },
  { name: 'iPad Landscape', width: 1180, height: 820, isMobile: false },
  { name: 'Laptop 1440', width: 1440, height: 900, isMobile: false },
];

test.describe('Responsive Multi-Device Layout & Touch Target Audit', () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.name} (${vp.width}x${vp.height}): zero horizontal overflow & dropzone above the fold`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/compress-video', { waitUntil: 'networkidle' });

      // Assert zero horizontal overflow
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow on ${vp.name}`).toBeLessThanOrEqual(1);

      // Assert dropzone is visible above the fold
      const dropzone = page.getByTestId('studio-dropzone');
      await expect(dropzone).toBeVisible();
      const box = await dropzone.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.y).toBeLessThan(vp.height);

      // On mobile, verify primary interactive buttons meet >= 44px touch target height
      if (vp.isMobile) {
        const privacyBtnBox = await page.getByTestId('privacy-verify-btn-mobile').boundingBox();
        expect(privacyBtnBox!.height).toBeGreaterThanOrEqual(44);
        const demoBtnBox = await page.getByTestId('try-demo-btn').boundingBox();
        expect(demoBtnBox!.height).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
