import { describe, it, expect } from 'vitest';
import {
  canStreamCopy,
  computeSmartCompressionPlan,
  getQualityTierBitrate,
  isLegacyContainerFile,
  makeEven,
  parseFractionalFps,
} from '@/engine/quality';

describe('parseFractionalFps', () => {
  it('preserves 29.97 NTSC as 30000/1001', () => {
    const res = parseFractionalFps(29.97);
    expect(res.numerator).toBe(30000);
    expect(res.denominator).toBe(1001);
    expect(res.isFractional).toBe(true);
    expect(res.label).toContain('30000/1001');
  });

  it('preserves 23.976 Cinema as 24000/1001', () => {
    const res = parseFractionalFps(23.976);
    expect(res.numerator).toBe(24000);
    expect(res.denominator).toBe(1001);
    expect(res.isFractional).toBe(true);
  });

  it('preserves 59.94 as 60000/1001', () => {
    const res = parseFractionalFps(59.94);
    expect(res.numerator).toBe(60000);
    expect(res.denominator).toBe(1001);
  });

  it('does not confuse exact 24/30 fps footage with nearby NTSC rates', () => {
    expect(parseFractionalFps(24)).toMatchObject({ numerator: 24, denominator: 1, isFractional: false });
    expect(parseFractionalFps(30)).toMatchObject({ numerator: 30, denominator: 1, isFractional: false });
  });

  it('handles integer rates cleanly', () => {
    const res = parseFractionalFps(60);
    expect(res.numerator).toBe(60);
    expect(res.denominator).toBe(1);
    expect(res.isFractional).toBe(false);
  });
});

describe('computeSmartCompressionPlan (BPP auto-scaling)', () => {
  it('auto-scales 4K 60s video targeting 10 MB down to protect sharpness with even dimensions', () => {
    const plan = computeSmartCompressionPlan({
      targetMb: 10,
      durationSec: 60,
      width: 3840,
      height: 2160,
      fps: 30,
      codec: 'avc',
      hasAudio: true,
    });
    expect(plan.autoScaled).toBe(true);
    expect(plan.outputWidth % 2).toBe(0);
    expect(plan.outputHeight % 2).toBe(0);
    expect(plan.outputHeight).toBeLessThan(2160);
    expect(plan.videoBitrateBps).toBeGreaterThanOrEqual(150_000);
    expect(plan.scaleReason).toContain('Auto-scaled 4K');
  });

  it('does not downscale 1080p short clip targeting 25 MB', () => {
    const plan = computeSmartCompressionPlan({
      targetMb: 25,
      durationSec: 10,
      width: 1920,
      height: 1080,
      fps: 30,
      codec: 'avc',
      hasAudio: true,
    });
    expect(plan.autoScaled).toBe(false);
    expect(plan.outputWidth).toBe(1920);
    expect(plan.outputHeight).toBe(1080);
  });

  it('preserves original audio if source audio bitrate is already smaller than target', () => {
    const plan = computeSmartCompressionPlan({
      targetMb: 50,
      durationSec: 20,
      width: 1920,
      height: 1080,
      fps: 30,
      codec: 'avc',
      hasAudio: true,
      sourceAudioBitrateBps: 64_000,
    });
    expect(plan.keepOriginalAudio).toBe(true);
    expect(plan.audioBitrateBps).toBe(64_000);
  });

  it('halves 60fps to 30fps on extreme compression targets', () => {
    const plan = computeSmartCompressionPlan({
      targetMb: 2,
      durationSec: 120,
      width: 1920,
      height: 1080,
      fps: 60,
      codec: 'avc',
      hasAudio: true,
    });
    expect(plan.outputFps).toBe(30);
    expect(plan.videoBitrateBps).toBeGreaterThanOrEqual(150_000);
  });

  it('always produces even dimensions via makeEven', () => {
    expect(makeEven(1081)).toBe(1080);
    expect(makeEven(721)).toBe(720);
    expect(makeEven(1)).toBe(2);
  });

  it('computes perceptual quality tier bitrates monotonically', () => {
    const arch = getQualityTierBitrate('archive', 1920, 1080, 30, 'avc');
    const high = getQualityTierBitrate('high', 1920, 1080, 30, 'avc');
    const bal = getQualityTierBitrate('balanced', 1920, 1080, 30, 'avc');
    const small = getQualityTierBitrate('small', 1920, 1080, 30, 'avc');
    expect(arch).toBeGreaterThan(high);
    expect(high).toBeGreaterThan(bal);
    expect(bal).toBeGreaterThan(small);
  });
});

describe('canStreamCopy routing matrix', () => {
  it('chooses lossless stream copy for MOV (H.264/AAC) -> MP4', () => {
    const res = canStreamCopy({
      sourceVideoCodec: 'avc1.640028',
      sourceAudioCodec: 'mp4a.40.2',
      targetContainer: 'mp4',
      requiresPixelModification: false,
    });
    expect(res.allowed).toBe(true);
  });

  it('requires transcode for H.264 MP4 -> WebM', () => {
    const res = canStreamCopy({
      sourceVideoCodec: 'avc1.640028',
      sourceAudioCodec: 'mp4a.40.2',
      targetContainer: 'webm',
      requiresPixelModification: false,
    });
    expect(res.allowed).toBe(false);
  });

  it('requires transcode for VP9/Opus WebM -> MOV', () => {
    const res = canStreamCopy({
      sourceVideoCodec: 'vp09.00.41.08',
      sourceAudioCodec: 'opus',
      targetContainer: 'mov',
      requiresPixelModification: false,
    });
    expect(res.allowed).toBe(false);
  });

  it('detects legacy containers for lazy FFmpeg fallback', () => {
    expect(isLegacyContainerFile('old_clip.avi')).toBe(true);
    expect(isLegacyContainerFile('camera.WMV')).toBe(true);
    expect(isLegacyContainerFile('flash.flv')).toBe(true);
    expect(isLegacyContainerFile('modern.mp4')).toBe(false);
    expect(isLegacyContainerFile('iphone.mov')).toBe(false);
  });
});
