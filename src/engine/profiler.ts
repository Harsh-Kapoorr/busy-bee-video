import type { DeviceProfile } from './types';

let cachedProfile: DeviceProfile | null = null;

async function probeVideoEncoder(codec: string): Promise<{ supported: boolean; hardware: boolean }> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoEncoder.isConfigSupported !== 'function') {
    return { supported: false, hardware: false };
  }
  try {
    const hw = await VideoEncoder.isConfigSupported({
      codec,
      width: 1280,
      height: 720,
      bitrate: 2_000_000,
      framerate: 30,
      hardwareAcceleration: 'prefer-hardware',
    });
    if (hw.supported) return { supported: true, hardware: true };
  } catch {
    // try default
  }
  try {
    const sw = await VideoEncoder.isConfigSupported({
      codec,
      width: 1280,
      height: 720,
      bitrate: 2_000_000,
      framerate: 30,
    });
    return { supported: Boolean(sw.supported), hardware: false };
  } catch {
    return { supported: false, hardware: false };
  }
}

async function probeAudioEncoder(codec: string): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioEncoder.isConfigSupported !== 'function') {
    return false;
  }
  try {
    const res = await AudioEncoder.isConfigSupported({
      codec,
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 128000,
    });
    return Boolean(res.supported);
  } catch {
    return false;
  }
}

export async function getDeviceProfile(): Promise<DeviceProfile> {
  if (cachedProfile) return cachedProfile;

  const hasWebCodecs =
    typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined';

  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;

  let hasWebGl2 = false;
  try {
    if (typeof OffscreenCanvas !== 'undefined') {
      const c = new OffscreenCanvas(16, 16);
      hasWebGl2 = Boolean(c.getContext('webgl2'));
    } else if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      hasWebGl2 = Boolean(c.getContext('webgl2'));
    }
  } catch {
    hasWebGl2 = false;
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const deviceMemory =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8)
      : 8;
  const isTouchMobile =
    /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || deviceMemory <= 4;

  // Storage capability tier
  let storageTier: 1 | 2 | 3 = 3;
  let storageLabel = 'In-Memory Buffer (Private Mode Fallback)';

  const hasSavePicker =
    typeof window !== 'undefined' && 'showSaveFilePicker' in window;
  let hasOpfs = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
      await navigator.storage.getDirectory();
      hasOpfs = true;
    }
  } catch {
    hasOpfs = false;
  }

  if (hasSavePicker) {
    storageTier = 1;
    storageLabel = 'Direct-to-Disk Streaming (File System Access)';
  } else if (hasOpfs) {
    storageTier = 2;
    storageLabel = 'OPFS Streaming Active (Zero Heap Bloat)';
  }

  const [avc, hevc, vp9, av1, aac, opus, mp3, flac] = await Promise.all([
    probeVideoEncoder('avc1.4d002a'),
    probeVideoEncoder('hvc1.1.6.L120.90'),
    probeVideoEncoder('vp09.00.41.08'),
    probeVideoEncoder('av01.0.08M.08'),
    probeAudioEncoder('mp4a.40.2'),
    probeAudioEncoder('opus'),
    probeAudioEncoder('mp3'),
    probeAudioEncoder('flac'),
  ]);

  const hardwareAcceleration: DeviceProfile['hardwareAcceleration'] = avc.hardware
    ? 'hardware'
    : avc.supported
      ? 'software'
      : 'unknown';

  cachedProfile = {
    hasWebCodecs,
    hasWebGpu,
    hasWebGl2,
    storageTier,
    storageLabel,
    isMobile: isTouchMobile,
    maxInFlightFrames: isTouchMobile ? 3 : 8,
    maxConcurrentBatch: isTouchMobile ? 1 : deviceMemory >= 8 ? 2 : 1,
    supportedVideoEncoders: {
      avc: avc.supported,
      hevc: hevc.supported,
      vp9: vp9.supported,
      av1: av1.supported,
    },
    supportedAudioEncoders: {
      aac,
      opus,
      mp3,
      flac,
    },
    hardwareAcceleration,
  };

  return cachedProfile;
}
