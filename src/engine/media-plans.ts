/** Shared time/size math. Keep preview, processing and exported reports on the same clock. */
export function requireDuration(duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('Could not determine a valid media duration.');
  return duration;
}

export function planSegments(duration: number, segmentSec: number): Array<{ start: number; end: number }> {
  requireDuration(duration);
  if (!Number.isFinite(segmentSec) || segmentSec < 0.1) throw new Error('Each part must be at least 0.1 seconds.');
  const count = Math.ceil(duration / segmentSec - 1e-10);
  if (count > 10000) throw new Error('This selection creates more than 10,000 parts. Increase the part length.');
  return Array.from({ length: count }, (_, i) => ({ start: i * segmentSec, end: Math.min(duration, (i + 1) * segmentSec) }));
}

export function frameClock(duration: number, fps: number): { count: number; timestamp: (i: number) => number; duration: (i: number) => number } {
  requireDuration(duration);
  if (!Number.isFinite(fps) || fps <= 0 || fps > 240) throw new Error('Choose a frame rate between 1 and 240 fps.');
  return {
    count: Math.ceil(duration * fps - 1e-8),
    timestamp: (i) => i / fps,
    duration: (i) => Math.min(1 / fps, Math.max(0, duration - i / fps)),
  };
}

/** GIF delays are integer centiseconds. Round cumulative time to avoid 24/30fps drift. */
export function gifFrameDelay(frame: number, fps: number, duration: number): number {
  const end = Math.min(duration, (frame + 1) / fps);
  return Math.max(2, Math.round(end * 100) - Math.round(frame / fps * 100));
}

export function targetSizeBytes(mb: number, unit: 'MB' | 'MiB' = 'MB'): number {
  if (!Number.isFinite(mb) || mb <= 0) throw new Error('Choose a positive target file size.');
  return Math.floor(mb * (unit === 'MiB' ? 1024 * 1024 : 1_000_000));
}

export function limitSample(value: number, soft: boolean): number {
  if (!Number.isFinite(value)) return 0;
  // Unity and quieter samples pass through unchanged; only the upper 10% has a soft knee.
  if (!soft) return Math.max(-1, Math.min(1, value));
  const magnitude = Math.abs(value);
  return magnitude <= 0.9 ? value : Math.sign(value) * (0.9 + 0.1 * Math.tanh((magnitude - 0.9) / 0.1));
}
