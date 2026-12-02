import {
  Output,
  Mp4OutputFormat,
  BufferTarget,
  CanvasSource,
  AudioBufferSource,
  QUALITY_HIGH,
} from 'mediabunny';
import { ensureAacEncoder } from './codecs';

/**
 * Synthesizes a crisp 4-second 720p H.264 + AAC demo video clip 100% locally
 * in the browser so users can test any tool immediately without hunting for a file.
 */
export async function generateLocalDemoVideo(_retriedAacPolyfill = false): Promise<File> {
  await ensureAacEncoder(_retriedAacPolyfill);

  const width = 1280;
  const height = 720;
  const fps = 30;
  const durationSec = 4;
  const totalFrames = fps * durationSec;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D unavailable for demo clip generation.');

  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  const videoSource = new CanvasSource(canvas, {
    codec: 'avc',
    bitrate: QUALITY_HIGH,
  });
  output.addVideoTrack(videoSource, { frameRate: fps });

  // Synthesize gentle 48kHz stereo harmonic chord
  const sampleRate = 48000;
  const numSamples = sampleRate * durationSec;
  const audioCtx = new OfflineAudioContext(2, numSamples, sampleRate);
  const audioBuffer = audioCtx.createBuffer(2, numSamples, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = audioBuffer.getChannelData(ch);
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const env = Math.min(1, t * 4) * Math.min(1, (durationSec - t) * 4);
      const tone =
        0.14 * Math.sin(2 * Math.PI * 261.63 * t) +
        0.1 * Math.sin(2 * Math.PI * 329.63 * t) +
        0.08 * Math.sin(2 * Math.PI * (ch === 0 ? 392.0 : 523.25) * t);
      data[i] = tone * env;
    }
  }

  const audioSource = new AudioBufferSource({
    codec: 'aac',
    bitrate: 128_000,
  });
  output.addAudioTrack(audioSource);

  await output.start();

  const colors = ['#6366F1', '#22D3EE', '#10B981', '#F59E0B', '#F43F5E', '#A855F7'];

  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    const progress = t / durationSec;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0A0A0C');
    grad.addColorStop(1, '#181826');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const barW = width / colors.length;
    for (let i = 0; i < colors.length; i++) {
      ctx.fillStyle = colors[i]!;
      ctx.fillRect(i * barW, 0, barW + 1, 24);
    }

    const orbX = 160 + (width - 320) * (0.5 + 0.45 * Math.sin(progress * Math.PI * 2));
    const orbY = height * 0.48 + 90 * Math.cos(progress * Math.PI * 4);
    const orbGrad = ctx.createRadialGradient(orbX, orbY, 12, orbX, orbY, 140);
    orbGrad.addColorStop(0, 'rgba(34, 211, 238, 0.95)');
    orbGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.45)');
    orbGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 140, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 52px sans-serif';
    ctx.fillText('BUSY BEE VIDEO DEMO', 72, 130);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 24px sans-serif';
    ctx.fillText('By DEmotion (trydemotion.com) • 1280x720 • 30fps • 48kHz Stereo', 72, 174);

    const secs = Math.floor(t);
    const framesRem = f % fps;
    const tc = `00:00:0${secs}.${String(framesRem).padStart(2, '0')}`;
    ctx.fillStyle = '#22D3EE';
    ctx.font = '600 72px monospace';
    ctx.fillText(tc, 72, height - 96);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(72, height - 54, width - 144, 10);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(72, height - 54, (width - 144) * progress, 10);

    await videoSource.add(t, 1 / fps);
  }

  videoSource.close();
  try {
    await audioSource.add(audioBuffer);
    audioSource.close();
    await output.finalize();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return generateLocalDemoVideo(true);
    }
    throw err;
  }

  if (!target.buffer) {
    throw new Error('Failed to finalize synthetic demo video.');
  }
  return new File([target.buffer], 'busy-bee-demo-720p.mp4', { type: 'video/mp4' });
}
