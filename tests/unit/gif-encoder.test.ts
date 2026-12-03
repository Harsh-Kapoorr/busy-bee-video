import { describe, it, expect } from 'vitest';
import { encodeGif89a } from '@/engine/gif-encoder';

describe('GIF89a pure TypeScript encoder', () => {
  it('encodes valid GIF89a header and trailer with dithering enabled', async () => {
    const width = 16;
    const height = 16;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      rgba[i * 4] = (i * 17) % 256;
      rgba[i * 4 + 1] = (i * 31) % 256;
      rgba[i * 4 + 2] = (i * 53) % 256;
      rgba[i * 4 + 3] = 255;
    }

    const blob = encodeGif89a(
      width,
      height,
      [
        { rgba, delayCs: 10 },
        { rgba, delayCs: 10 },
      ],
      { loopCount: 0, dither: true }
    );

    expect(blob.type).toBe('image/gif');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const header = new TextDecoder().decode(bytes.subarray(0, 6));
    expect(header).toBe('GIF89a');
    expect(bytes[bytes.length - 1]).toBe(0x3b); // GIF trailer
  });
});

it('omits the looping extension when play-once is selected', async () => {
  const rgba = new Uint8ClampedArray(16 * 16 * 4).fill(255);
  const once = encodeGif89a(16, 16, [{ rgba, delayCs: 10 }], { loopCount: 1 });
  const repeat = encodeGif89a(16, 16, [{ rgba, delayCs: 10 }], { loopCount: 0 });
  expect(new TextDecoder().decode(await once.arrayBuffer())).not.toContain('NETSCAPE2.0');
  expect(new TextDecoder().decode(await repeat.arrayBuffer())).toContain('NETSCAPE2.0');
});
