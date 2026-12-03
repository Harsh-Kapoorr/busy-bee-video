import { expect, it } from 'vitest';
import { regionAtTime, privacyRegions } from '@/engine/privacy-regions';
import type { PrivacyRegion } from '@/engine/types';
const region: PrivacyRegion = { xPercent: 10, yPercent: 10, widthPercent: 20, heightPercent: 20, strength: 16, keyframes: [
  { time: 1, xPercent: 10, yPercent: 20, widthPercent: 20, heightPercent: 30 },
  { time: 3, xPercent: 50, yPercent: 60, widthPercent: 40, heightPercent: 50 },
] };
it('interpolates manual redaction movement without extending beyond its end positions', () => {
  expect(regionAtTime(region, 2)).toMatchObject({ xPercent: 30, yPercent: 40, widthPercent: 30, heightPercent: 40 });
  expect(regionAtTime(region, 0).xPercent).toBe(10);
  expect(regionAtTime(region, 8).xPercent).toBe(50);
  expect(region.keyframes![0]!.xPercent).toBe(10);
});
it('keeps every additional privacy region in the render list', () => {
  expect(privacyRegions({ ...region, regions: [{ ...region, mode: 'solid' }, { ...region, mode: 'pixelate' }] })).toHaveLength(3);
});
