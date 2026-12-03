import { describe, expect, it } from 'vitest';
import { frameClock, gifFrameDelay, limitSample, planSegments, targetSizeBytes } from '@/engine/media-plans';

describe('complete media timelines', () => {
  it('retains more than twenty split parts and the tiny tail', () => {
    const parts = planSegments(600.12, 30);
    expect(parts).toHaveLength(21);
    expect(parts.at(-1)).toEqual({ start: 600, end: 600.12 });
    expect(parts.reduce((total, p) => total + p.end - p.start, 0)).toBeCloseTo(600.12, 8);
    expect(parts.every((p, i) => i === 0 || p.start === parts[i - 1]!.end)).toBe(true);
  });
  it('does not invent a zero-length part at floating point boundaries', () => {
    expect(planSegments(0.3, 0.1)).toHaveLength(3);
    expect(() => planSegments(5, 0)).toThrow();
    expect(() => planSegments(Number.NaN, 10)).toThrow();
  });
  it('preserves total GIF time at 24 and 30 fps', () => {
    for (const fps of [10, 15, 24, 30]) {
      const duration = 13.27;
      const count = frameClock(duration, fps).count;
      const sum = Array.from({ length: count }, (_, i) => gifFrameDelay(i, fps, duration)).reduce((a, b) => a + b, 0);
      expect(Math.abs(sum / 100 - duration)).toBeLessThanOrEqual(0.021);
    }
  });
  it('does not cap a timelapse or reverse at 450 or 360 frames', () => {
    const clock = frameClock(60, 30);
    expect(clock.count).toBe(1800);
    expect(clock.timestamp(1799) + clock.duration(1799)).toBeCloseTo(60, 10);
  });
  it('keeps a rational NTSC clock from accumulating timing drift', () => {
    const clock = frameClock(3600, 30000 / 1001);
    expect(clock.timestamp(clock.count - 1) + clock.duration(clock.count - 1)).toBeCloseTo(3600, 8);
    expect(clock.timestamp(100000)).toBeCloseTo(100000 * 1001 / 30000, 8);
  });
});

describe('size and audio semantics', () => {
  it('uses the selected MB or MiB byte ceiling with no hidden minimum', () => {
    expect(targetSizeBytes(10)).toBe(10_000_000);
    expect(targetSizeBytes(10, 'MiB')).toBe(10_485_760);
    expect(targetSizeBytes(0.1)).toBe(100_000);
    expect(() => targetSizeBytes(Infinity)).toThrow();
  });
  it('passes ordinary audio through unchanged and limits overloads symmetrically', () => {
    for (const sample of [-0.8, -0.1, 0, 0.1, 0.8]) expect(limitSample(sample, true)).toBe(sample);
    expect(limitSample(4, true)).toBeLessThanOrEqual(1);
    expect(limitSample(-4, true)).toBe(-limitSample(4, true));
    expect(limitSample(NaN, true)).toBe(0);
  });
});
