import { describe, it, expect } from 'vitest';
import {
  classifyMetadataTag,
  mergeMetadataTagLists,
  scanBufferForMetadataTags,
} from '@/engine/metadata';

describe('metadata risk classifier & scanner', () => {
  it('classifies ISO-6709 GPS coordinates as high risk', () => {
    const tag = classifyMetadataTag('location', '+28.6139+077.2090/');
    expect(tag.category).toBe('gps');
    expect(tag.risk).toBe('high');
  });

  it('classifies Apple QuickTime model as high-risk device tag', () => {
    const tag = classifyMetadataTag('com.apple.quicktime.model', 'iPhone 16 Pro');
    expect(tag.category).toBe('device');
    expect(tag.risk).toBe('high');
  });

  it('scans raw container bytes for GPS and QuickTime tags', () => {
    const raw = new TextEncoder().encode(
      'ftypqt  moov....com.apple.quicktime.location.ISO6709 +28.6139+077.2090/ .... iPhone 16 Pro'
    );
    const found = scanBufferForMetadataTags(raw);
    expect(found.some((t) => t.category === 'gps' && t.value.includes('+28.6139+077.2090'))).toBe(true);
    expect(found.some((t) => t.category === 'device')).toBe(true);
  });

  it('sorts merged tags with high risk first', () => {
    const merged = mergeMetadataTagLists(
      { encoder: 'Lavf60.16.100', creationTime: '2026-01-01T00:00:00Z' },
      [classifyMetadataTag('location', '+28.6139+077.2090/')]
    );
    expect(merged[0]?.risk).toBe('high');
    expect(merged[0]?.category).toBe('gps');
  });
});
