/**
 * Pure TypeScript GIF89a Encoder with 256-color Median-Cut Palette Quantization
 * and optional Floyd-Steinberg Error Diffusion Dithering.
 * Runs 100% locally in-browser with zero external dependencies.
 */

interface ColorBox {
  colors: Uint8Array[];
  rMin: number;
  rMax: number;
  gMin: number;
  gMax: number;
  bMin: number;
  bMax: number;
}

function makeBox(colors: Uint8Array[]): ColorBox {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i]!;
    const r = c[0]!, g = c[1]!, b = c[2]!;
    if (r < rMin) rMin = r;
    if (r > rMax) rMax = r;
    if (g < gMin) gMin = g;
    if (g > gMax) gMax = g;
    if (b < bMin) bMin = b;
    if (b > bMax) bMax = b;
  }
  return { colors, rMin, rMax, gMin, gMax, bMin, bMax };
}

function buildMedianCutPalette(rgba: Uint8ClampedArray, maxColors = 256): Uint8Array {
  // Sample pixels (stride for speed on larger frames)
  const totalPixels = rgba.length / 4;
  const stride = Math.max(1, Math.floor(totalPixels / 12000));
  const samples: Uint8Array[] = [];
  for (let i = 0; i < totalPixels; i += stride) {
    const off = i * 4;
    samples.push(new Uint8Array([rgba[off]!, rgba[off + 1]!, rgba[off + 2]!]));
  }

  const boxes: ColorBox[] = [makeBox(samples)];
  while (boxes.length < maxColors) {
    let bestIdx = -1;
    let bestRange = -1;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]!;
      if (b.colors.length < 2) continue;
      const range = Math.max(b.rMax - b.rMin, b.gMax - b.gMin, b.bMax - b.bMin);
      if (range > bestRange) {
        bestRange = range;
        bestIdx = i;
      }
    }
    if (bestIdx === -1 || bestRange <= 0) break;

    const box = boxes.splice(bestIdx, 1)[0]!;
    const rRange = box.rMax - box.rMin;
    const gRange = box.gMax - box.gMin;
    const bRange = box.bMax - box.bMin;
    const channel = rRange >= gRange && rRange >= bRange ? 0 : gRange >= bRange ? 1 : 2;

    box.colors.sort((a, b) => a[channel]! - b[channel]!);
    const mid = Math.floor(box.colors.length / 2);
    boxes.push(makeBox(box.colors.slice(0, mid)));
    boxes.push(makeBox(box.colors.slice(mid)));
  }

  const palette = new Uint8Array(256 * 3);
  for (let i = 0; i < Math.min(256, boxes.length); i++) {
    const b = boxes[i]!;
    let r = 0, g = 0, bl = 0;
    const n = Math.max(1, b.colors.length);
    for (let j = 0; j < b.colors.length; j++) {
      r += b.colors[j]![0]!;
      g += b.colors[j]![1]!;
      bl += b.colors[j]![2]!;
    }
    palette[i * 3] = Math.round(r / n);
    palette[i * 3 + 1] = Math.round(g / n);
    palette[i * 3 + 2] = Math.round(bl / n);
  }
  return palette;
}

function findNearestColor(
  r: number,
  g: number,
  b: number,
  palette: Uint8Array,
  cache: Map<number, number>
): number {
  // 5-bit per channel lookup cache
  const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
  const hit = cache.get(key);
  if (hit !== undefined) return hit;

  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < 256; i++) {
    const dr = r - palette[i * 3]!;
    const dg = g - palette[i * 3 + 1]!;
    const db = b - palette[i * 3 + 2]!;
    // Perceptual luminance-weighted Euclidean distance
    const dist = dr * dr * 2 + dg * dg * 4 + db * db * 3;
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
      if (dist === 0) break;
    }
  }
  cache.set(key, best);
  return best;
}

function quantizeFrame(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: Uint8Array,
  dither: boolean
): Uint8Array {
  const indices = new Uint8Array(width * height);
  const cache = new Map<number, number>();

  if (!dither) {
    for (let i = 0; i < width * height; i++) {
      const off = i * 4;
      indices[i] = findNearestColor(rgba[off]!, rgba[off + 1]!, rgba[off + 2]!, palette, cache);
    }
    return indices;
  }

  // Floyd-Steinberg dithering on float working buffer
  const buf = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    buf[i * 3] = rgba[i * 4]!;
    buf[i * 3 + 1] = rgba[i * 4 + 1]!;
    buf[i * 3 + 2] = rgba[i * 4 + 2]!;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx * 3;
      const r = Math.max(0, Math.min(255, Math.round(buf[p]!)));
      const g = Math.max(0, Math.min(255, Math.round(buf[p + 1]!)));
      const b = Math.max(0, Math.min(255, Math.round(buf[p + 2]!)));

      const palIdx = findNearestColor(r, g, b, palette, cache);
      indices[idx] = palIdx;

      const er = r - palette[palIdx * 3]!;
      const eg = g - palette[palIdx * 3 + 1]!;
      const eb = b - palette[palIdx * 3 + 2]!;

      const spread = (nx: number, ny: number, factor: number) => {
        if (nx < 0 || nx >= width || ny >= height) return;
        const np = (ny * width + nx) * 3;
        buf[np] = buf[np]! + er * factor;
        buf[np + 1] = buf[np + 1]! + eg * factor;
        buf[np + 2] = buf[np + 2]! + eb * factor;
      };

      spread(x + 1, y, 7 / 16);
      spread(x - 1, y + 1, 3 / 16);
      spread(x, y + 1, 5 / 16);
      spread(x + 1, y + 1, 1 / 16);
    }
  }

  return indices;
}

function lzwEncode(indices: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  const out: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;
  const subBlock: number[] = [];

  const flushSubBlock = () => {
    if (subBlock.length > 0) {
      out.push(subBlock.length);
      for (let i = 0; i < subBlock.length; i++) out.push(subBlock[i]!);
      subBlock.length = 0;
    }
  };

  const emitCode = (code: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      subBlock.push(bitBuf & 0xff);
      if (subBlock.length === 255) flushSubBlock();
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  let dict = new Map<number, number>();
  const resetDict = () => {
    dict = new Map<number, number>();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  emitCode(clearCode);
  let prefix = indices[0] ?? 0;

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i]!;
    const key = (prefix << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
    } else {
      emitCode(prefix);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        emitCode(clearCode);
        resetDict();
      }
      prefix = k;
    }
  }

  emitCode(prefix);
  emitCode(eoiCode);
  if (bitCount > 0) {
    subBlock.push(bitBuf & 0xff);
  }
  flushSubBlock();
  out.push(0); // block terminator
  return new Uint8Array(out);
}

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  delayCs: number; // centiseconds (1/100s)
}

export function encodeGif89a(
  width: number,
  height: number,
  frames: GifFrameInput[],
  options?: { loopCount?: number; dither?: boolean }
): Blob {
  if (frames.length === 0) {
    throw new Error('Cannot encode GIF with zero frames.');
  }

  const loopCount = options?.loopCount ?? 0;
  const dither = options?.dither ?? true;

  // Build global palette from first + middle frame for balanced color fidelity
  const globalPalette = buildMedianCutPalette(frames[0]!.rgba, 256);

  const chunks: Uint8Array[] = [];

  // Header: GIF89a
  chunks.push(new TextEncoder().encode('GIF89a'));

  // Logical Screen Descriptor (7 bytes)
  const lsd = new Uint8Array(7);
  lsd[0] = width & 0xff;
  lsd[1] = (width >> 8) & 0xff;
  lsd[2] = height & 0xff;
  lsd[3] = (height >> 8) & 0xff;
  lsd[4] = 0xf7; // GCT flag=1, color res=7, sort=0, size=7 (256 colors)
  lsd[5] = 0; // bg color
  lsd[6] = 0; // pixel aspect ratio
  chunks.push(lsd);

  // Global Color Table (768 bytes)
  chunks.push(globalPalette);

  // NETSCAPE2.0 Application Extension for looping
  const netscape = new Uint8Array([
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01,
    loopCount & 0xff, (loopCount >> 8) & 0xff,
    0x00,
  ]);
  if (loopCount !== 1) chunks.push(netscape);

  for (const frame of frames) {
    const delay = Math.max(2, Math.round(frame.delayCs));
    // Graphic Control Extension
    chunks.push(
      new Uint8Array([
        0x21, 0xf9, 0x04,
        0x04, // disposal = none
        delay & 0xff, (delay >> 8) & 0xff,
        0x00, // transparent index
        0x00,
      ])
    );

    // Image Descriptor
    const imgDesc = new Uint8Array(10);
    imgDesc[0] = 0x2c;
    imgDesc[5] = width & 0xff;
    imgDesc[6] = (width >> 8) & 0xff;
    imgDesc[7] = height & 0xff;
    imgDesc[8] = (height >> 8) & 0xff;
    imgDesc[9] = 0x00; // use global color table
    chunks.push(imgDesc);

    // LZW Minimum Code Size = 8
    chunks.push(new Uint8Array([0x08]));

    const indices = quantizeFrame(frame.rgba, width, height, globalPalette, dither);
    chunks.push(lzwEncode(indices, 8));
  }

  // GIF Trailer
  chunks.push(new Uint8Array([0x3b]));

  return new Blob(chunks as BlobPart[], { type: 'image/gif' });
}
