import { reportToolResult } from './workspaceEvents';
import { downloadZip as createZipStream } from 'client-zip';

export function getBasePath(): string {
  if (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) {
    return import.meta.env.BASE_URL.replace(/\/+$/, '');
  }
  return '/busybee-video';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadBlob(blob: Blob, filename: string, report = true): void {
  const url = URL.createObjectURL(new Blob([blob], { type:'application/octet-stream' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.tabIndex = -1;
  a.setAttribute('aria-hidden', 'true');
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 1500);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  if (report) reportToolResult({kind:'download',blob,filename});
}

export async function downloadZipBundle(
  entries: Array<{ name: string; input: Blob | Uint8Array | string }>,
  zipFilename: string
): Promise<void> {
  const response = createZipStream(entries);
  const blob = await response.blob();
  downloadBlob(blob, zipFilename);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    reportToolResult({kind:'copy'});
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (!ok) throw new Error('Copy was blocked by your browser. Select the result text and copy it manually.');
    reportToolResult({kind:'copy'});
    return true;
  }
}

export function fileToImage(file: File | Blob): Promise<HTMLImageElement> {
  if (file.size > 50 * 1024 * 1024) return Promise.reject(new Error('Use an image smaller than 50 MB. Your original file has not been changed.'));
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.naturalWidth * img.naturalHeight > 32_000_000 || Math.max(img.naturalWidth,img.naturalHeight) > 16384) { reject(new Error('Use an image under 32 megapixels and 16,384 pixels per side.')); return; }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image file.'));
    };
    img.src = url;
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string = 'image/png',
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.type === mimeType) resolve(blob);
        else if (blob) reject(new Error(`This browser cannot export ${mimeType}. Choose PNG or JPEG instead; your input is unchanged.`));
        else reject(new Error(`Failed to encode ${mimeType}`));
      },
      mimeType,
      quality
    );
  });
}

let pdfjsConfigured = false;
export async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  if (!pdfjsConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = `${getBasePath()}/wasm/pdf.worker.min.mjs`;
    pdfjsConfigured = true;
  }
  return pdfjs;
}

export async function loadPdfLib() {
  return import('pdf-lib');
}

export function parsePageRanges(input: string, maxPages: number): number[] {
  const result: number[] = [];
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    const match = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (match) {
      const start = Math.max(1, Math.min(maxPages, parseInt(match[1]!, 10)));
      const end = Math.max(1, Math.min(maxPages, parseInt(match[2]!, 10)));
      const step = start <= end ? 1 : -1;
      for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
        result.push(p - 1);
      }
    } else if (/^\d+$/.test(part)) {
      const n = parseInt(part, 10);
      if (n >= 1 && n <= maxPages) result.push(n - 1);
    }
  }
  return result;
}

export function encodeWavSlice(
  buffer: AudioBuffer,
  startSec: number,
  endSec: number,
  fadeInSec: number = 0,
  fadeOutSec: number = 0
): Blob {
  const sampleRate = buffer.sampleRate;
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(buffer.length, Math.floor(endSec * sampleRate));
  const length = Math.max(1, endSample - startSample);

  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  const fadeInSamples = Math.floor(fadeInSec * sampleRate);
  const fadeOutSamples = Math.floor(fadeOutSec * sampleRate);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    let gain = 1;
    if (fadeInSamples > 0 && i < fadeInSamples) {
      gain *= i / fadeInSamples;
    }
    if (fadeOutSamples > 0 && i >= length - fadeOutSamples) {
      gain *= Math.max(0, (length - 1 - i) / fadeOutSamples);
    }

    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, (channels[c]![startSample + i] ?? 0) * gain));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([ab], { type: 'audio/wav' });
}

export function sanitizeFilename(name: string, fallback = 'busy-bee-export'): string {
  const clean = name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || fallback;
}
