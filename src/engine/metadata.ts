import type { MetadataTagEntry } from './types';

const ISO6709_REGEX = /[+-]\d{2}\.\d{3,}[+-]\d{3}\.\d{3,}(?:[+-]\d+(?:\.\d+)?)?\/?/;

export function classifyMetadataTag(key: string, value: string): MetadataTagEntry {
  const k = key.toLowerCase();
  const v = String(value).trim();

  if (
    k.includes('location') ||
    k.includes('gps') ||
    k.includes('xyz') ||
    ISO6709_REGEX.test(v)
  ) {
    return {
      key,
      value: v,
      category: 'gps',
      risk: 'high',
      description: 'Reveals exact physical GPS coordinates where this video was filmed.',
    };
  }

  if (
    k.includes('make') ||
    k.includes('model') ||
    k.includes('serial') ||
    k.includes('device') ||
    k.includes('android') ||
    k.includes('apple.quicktime')
  ) {
    return {
      key,
      value: v,
      category: 'device',
      risk: 'high',
      description: 'Identifies your phone, camera hardware model, or device identifier.',
    };
  }

  if (k.includes('date') || k.includes('time') || k.includes('creation')) {
    return {
      key,
      value: v,
      category: 'timestamp',
      risk: 'medium',
      description: 'Exposes the exact date, time, and timezone of recording.',
    };
  }

  if (k.includes('software') || k.includes('encoder') || k.includes('handler') || k.includes('writing')) {
    return {
      key,
      value: v,
      category: 'software',
      risk: 'low',
      description: 'Shows editing software or encoding library signature.',
    };
  }

  return {
    key,
    value: v,
    category: 'general',
    risk: 'low',
    description: 'Embedded container metadata tag.',
  };
}

/**
 * Scans raw container bytes (header + tail atoms) for ISO-6709 GPS coordinates
 * and Apple QuickTime / MP4 / MKV metadata strings that demuxers sometimes omit.
 */
export function scanBufferForMetadataTags(buffer: Uint8Array): MetadataTagEntry[] {
  const found = new Map<string, MetadataTagEntry>();
  const decoder = new TextDecoder('latin1');

  // Inspect up to first 512 KB and last 512 KB (moov atom can be at head or tail)
  const slices: Uint8Array[] = [];
  if (buffer.byteLength <= 1024 * 1024) {
    slices.push(buffer);
  } else {
    slices.push(buffer.subarray(0, 512 * 1024));
    slices.push(buffer.subarray(buffer.byteLength - 512 * 1024));
  }

  for (const slice of slices) {
    const text = decoder.decode(slice);

    // 1. Direct ISO-6709 GPS coordinate pattern (e.g. +28.6139+077.2090/)
    const gpsMatches = text.match(/[+-]\d{2}\.\d{3,}[+-]\d{3}\.\d{3,}(?:[+-]\d+(?:\.\d+)?)?\/?/g);
    if (gpsMatches) {
      for (const m of gpsMatches) {
        const key = 'location (ISO-6709 GPS)';
        if (!found.has(key)) {
          found.set(key, classifyMetadataTag(key, m));
        }
      }
    }

    // 2. QuickTime keys (com.apple.quicktime.*)
    const qtKeys = [
      'com.apple.quicktime.location.ISO6709',
      'com.apple.quicktime.make',
      'com.apple.quicktime.model',
      'com.apple.quicktime.software',
      'com.apple.quicktime.creationdate',
    ];
    for (const qtKey of qtKeys) {
      const idx = text.indexOf(qtKey);
      if (idx !== -1) {
        // Extract nearby printable value if present
        const windowStr = text.slice(idx + qtKey.length, idx + qtKey.length + 120);
        const printable = windowStr.match(/[A-Za-z0-9+.\-/: ]{4,64}/);
        const val = printable ? printable[0].trim() : '(present in QuickTime atom)';
        if (!found.has(qtKey)) {
          found.set(qtKey, classifyMetadataTag(qtKey, val));
        }
      }
    }

    // 3. Common iPhone/Android device strings inside atoms
    const deviceMatch = text.match(/\b(iPhone\s?\d{1,2}(?:\s?(?:Pro|Max|Plus|Mini))*|Pixel\s?\d(?:\s?Pro)?|Galaxy\s?S\d{2})\b/);
    if (deviceMatch && !found.has('device.model')) {
      found.set('device.model', classifyMetadataTag('device.model', deviceMatch[0]));
    }
  }

  return Array.from(found.values());
}

export function mergeMetadataTagLists(
  parsedTags: Record<string, unknown> | null | undefined,
  rawBufferTags: MetadataTagEntry[]
): MetadataTagEntry[] {
  const map = new Map<string, MetadataTagEntry>();

  if (parsedTags) {
    for (const [key, rawVal] of Object.entries(parsedTags)) {
      if (rawVal === undefined || rawVal === null) continue;
      if (key === 'images' || key === 'raw') continue;
      const val =
        rawVal instanceof Date
          ? rawVal.toISOString()
          : typeof rawVal === 'object'
            ? JSON.stringify(rawVal)
            : String(rawVal);
      if (!val.trim()) continue;
      map.set(key, classifyMetadataTag(key, val));
    }
  }

  for (const entry of rawBufferTags) {
    if (!map.has(entry.key)) {
      map.set(entry.key, entry);
    }
  }

  const riskOrder = { high: 0, medium: 1, low: 2 };
  return Array.from(map.values()).sort((a, b) => riskOrder[a.risk] - riskOrder[b.risk]);
}
