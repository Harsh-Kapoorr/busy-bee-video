/** Animated WebP muxer using native canvas-encoded frames.
 * Container reference: https://developers.google.com/speed/webp/docs/riff_container
 */
const ascii = (text: string) => new TextEncoder().encode(text);
function u24(bytes: Uint8Array, offset: number, value: number) {
  bytes[offset] = value & 255; bytes[offset + 1] = (value >>> 8) & 255; bytes[offset + 2] = (value >>> 16) & 255;
}
function chunk(tag: string, payload: Blob): Blob {
  const header = new Uint8Array(8);
  header.set(ascii(tag)); new DataView(header.buffer).setUint32(4, payload.size, true);
  return new Blob([header, payload, ...(payload.size % 2 ? [new Uint8Array(1)] : [])]);
}
export class AnimatedWebpEncoder {
  private frames: Blob[] = [];
  private hasAlpha = false;
  constructor(private width: number, private height: number, private loopCount: number) {}
  async addFrame(still: Blob, durationMs: number): Promise<void> {
    const bytes = new Uint8Array(await still.arrayBuffer());
    const decoder = new TextDecoder();
    if (decoder.decode(bytes.subarray(0, 4)) !== 'RIFF' || decoder.decode(bytes.subarray(8, 12)) !== 'WEBP') throw new Error('Your browser cannot encode WebP images. Choose GIF instead.');
    const data = new DataView(bytes.buffer);
    const imageChunks: BlobPart[] = [];
    let foundImage = false;
    for (let offset = 12; offset + 8 <= bytes.length;) {
      const size = data.getUint32(offset + 4, true);
      if (offset + 8 + size > bytes.length) throw new Error('Invalid native WebP frame.');
      const tag = decoder.decode(bytes.subarray(offset, offset + 4));
      if (['ALPH', 'VP8 ', 'VP8L'].includes(tag)) {
        imageChunks.push(bytes.slice(offset, offset + 8 + size + (size % 2)));
        if (tag === 'ALPH') this.hasAlpha = true;
        if (tag === 'VP8L' && size >= 5 && (bytes[offset + 12]! & 0x10)) this.hasAlpha = true;
        if (tag !== 'ALPH') foundImage = true;
      }
      offset += 8 + size + (size % 2);
    }
    if (!foundImage) throw new Error('Native WebP frame has no image data.');
    const frame = new Uint8Array(16);
    u24(frame, 6, this.width - 1); u24(frame, 9, this.height - 1);
    u24(frame, 12, Math.max(1, Math.round(durationMs))); frame[15] = 2; // Replace full frame; no blend.
    this.frames.push(chunk('ANMF', new Blob([frame, ...imageChunks])));
  }
  finish(): Blob {
    if (!this.frames.length) throw new Error('No frames to animate.');
    const extended = new Uint8Array(10);
    extended[0] = 2 | (this.hasAlpha ? 16 : 0);
    u24(extended, 4, this.width - 1); u24(extended, 7, this.height - 1);
    const animation = new Uint8Array(6); animation[3] = 255;
    new DataView(animation.buffer).setUint16(4, this.loopCount, true);
    const body = new Blob([ascii('WEBP'), chunk('VP8X', new Blob([extended])), chunk('ANIM', new Blob([animation])), ...this.frames]);
    if (body.size > 0xfffffff6) throw new Error('WebP output exceeds the container size limit.');
    const header = new Uint8Array(8); header.set(ascii('RIFF')); new DataView(header.buffer).setUint32(4, body.size, true);
    return new Blob([header, body], { type: 'image/webp' });
  }
}
