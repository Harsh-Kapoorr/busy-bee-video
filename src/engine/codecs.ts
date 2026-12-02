import { canEncodeAudio } from 'mediabunny';

let aacRegistered = false;
let mp3Registered = false;
let flacRegistered = false;
let ac3Registered = false;

export async function ensureAacEncoder(forcePolyfill = false): Promise<void> {
  if (aacRegistered && !forcePolyfill) return;
  if (!forcePolyfill) {
    try {
      if (await canEncodeAudio('aac')) {
        aacRegistered = true;
        return;
      }
    } catch {
      // fallback to polyfill
    }
  }
  const mod = await import('@mediabunny/aac-encoder');
  mod.registerAacEncoder();
  aacRegistered = true;
}

export async function ensureMp3Encoder(): Promise<void> {
  if (mp3Registered) return;
  try {
    if (await canEncodeAudio('mp3')) {
      mp3Registered = true;
      return;
    }
  } catch {
    // fallback to polyfill
  }
  const mod = await import('@mediabunny/mp3-encoder');
  mod.registerMp3Encoder();
  mp3Registered = true;
}

export async function ensureFlacEncoder(): Promise<void> {
  if (flacRegistered) return;
  try {
    if (await canEncodeAudio('flac')) {
      flacRegistered = true;
      return;
    }
  } catch {
    // fallback to polyfill
  }
  const mod = await import('@mediabunny/flac-encoder');
  mod.registerFlacEncoder();
  flacRegistered = true;
}

export async function ensureAc3Support(): Promise<void> {
  if (ac3Registered) return;
  const mod = await import('@mediabunny/ac3');
  mod.registerAc3Decoder();
  ac3Registered = true;
}

/**
 * Lazy-loads the self-hosted single-threaded FFmpeg WASM core ONLY when a user
 * drops a legacy container (.avi, .wmv, .flv, .3gp) that Mediabunny cannot demux natively.
 * Decompresses /wasm/ffmpeg-core.wasm.gz (9.7 MiB, strictly under Cloudflare 25 MiB cap)
 * using the native browser DecompressionStream('gzip'). Zero external CDN URLs.
 */
export async function transcodeLegacyWithFfmpeg(
  file: File,
  targetExt: 'mp4' | 'webm' | 'mov' | 'mkv',
  onProgress?: (progress: number) => void
): Promise<Blob> {
  const base = (import.meta.env.BASE_URL || '/busybee-video').replace(/\/+$/, '');
  const [part0Res, part1Res, part2Res, coreJsRes] = await Promise.all([
    fetch(`${base}/wasm/ffmpeg-core.wasm.gz.part0`),
    fetch(`${base}/wasm/ffmpeg-core.wasm.gz.part1`),
    fetch(`${base}/wasm/ffmpeg-core.wasm.gz.part2`),
    fetch(`${base}/wasm/ffmpeg-core.js`),
  ]);
  if (!part0Res.ok || !part1Res.ok || !part2Res.ok) {
    throw new Error('Could not load local legacy decoder chunks.');
  }
  if (!coreJsRes.ok) {
    throw new Error('Could not load local legacy decoder script (/wasm/ffmpeg-core.js).');
  }

  onProgress?.(0.15);
  const gzBlob = new Blob([
    await part0Res.arrayBuffer(),
    await part1Res.arrayBuffer(),
    await part2Res.arrayBuffer(),
  ]);
  const decompressedStream = gzBlob.stream().pipeThrough(new DecompressionStream('gzip'));
  const wasmBlob = await new Response(decompressedStream, {
    headers: { 'Content-Type': 'application/wasm' },
  }).blob();
  const wasmUrl = URL.createObjectURL(wasmBlob);
  const coreJsUrl = URL.createObjectURL(
    new Blob([await coreJsRes.text()], { type: 'text/javascript' })
  );

  try {
    const mod = await import(/* @vite-ignore */ coreJsUrl);
    const createFFmpegCore = mod.default;
    const core = await createFFmpegCore({
      locateFile: (path: string) => (path.endsWith('.wasm') ? wasmUrl : path),
    });

    onProgress?.(0.35);
    const inputName = `/input.${file.name.split('.').pop() || 'avi'}`;
    const outputName = `/output.${targetExt}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    core.FS.writeFile(inputName, bytes);

    const args =
      targetExt === 'webm'
        ? ['-i', inputName, '-c:v', 'libvpx', '-b:v', '1500k', '-c:a', 'libopus', outputName]
        : ['-i', inputName, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', outputName];

    core.exec(...args);
    onProgress?.(0.9);
    const outBytes: Uint8Array = core.FS.readFile(outputName);
    const mime =
      targetExt === 'webm'
        ? 'video/webm'
        : targetExt === 'mov'
          ? 'video/quicktime'
          : targetExt === 'mkv'
            ? 'video/x-matroska'
            : 'video/mp4';
    onProgress?.(1);
    return new Blob(
      [outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer],
      { type: mime }
    );
  } finally {
    URL.revokeObjectURL(wasmUrl);
    URL.revokeObjectURL(coreJsUrl);
  }
}
