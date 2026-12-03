import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const FIXTURES_DIR = join(process.cwd(), 'tests', 'fixtures');
mkdirSync(FIXTURES_DIR, { recursive: true });

function runFfmpeg(args) {
  const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}` };
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
    stdio: 'inherit',
    env,
  });
}

function generateAll() {
  console.log('Generating synthetic test media fixtures in tests/fixtures/...');

  // 1. sample_1080p_h264.mp4 — 5s, 1080p, 29.97fps fractional NTSC, color bars + 48kHz AAC tone
  const sample1080 = join(FIXTURES_DIR, 'sample_1080p_h264.mp4');
  if (!existsSync(sample1080)) {
    runFfmpeg([
      '-f', 'lavfi', '-i', 'smptehdbars=size=1920x1080:rate=30000/1001:duration=5',
      '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=5',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', '-b:v', '2500k',
      '-c:a', 'aac', '-b:a', '128k',
      '-movflags', '+faststart',
      sample1080,
    ]);
  }

  // 2. sample_mov_hevc.mov — 4s, QuickTime MOV with rotation 90 and GPS metadata
  const sampleMov = join(FIXTURES_DIR, 'sample_mov_hevc.mov');
  if (!existsSync(sampleMov)) {
    runFfmpeg([
      '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=30:duration=4',
      '-f', 'lavfi', '-i', 'sine=frequency=660:sample_rate=48000:duration=4',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', '-b:v', '1500k',
      '-c:a', 'aac', '-b:a', '128k',
      '-metadata', 'location=+28.6139+077.2090/',
      '-metadata', 'com.apple.quicktime.location.ISO6709=+28.6139+077.2090/',
      '-metadata', 'com.apple.quicktime.make=Apple',
      '-metadata', 'com.apple.quicktime.model=iPhone 16 Pro',
      '-metadata', 'comment=Busy Bee GPS Test Fixture',
      '-metadata:s:v:0', 'rotate=90',
      '-movflags', '+faststart',
      sampleMov,
    ]);
  }

  // 3. sample_webm_vp9.webm — 4s, 720p VP9 + Opus
  const sampleWebm = join(FIXTURES_DIR, 'sample_webm_vp9.webm');
  if (!existsSync(sampleWebm)) {
    runFfmpeg([
      '-f', 'lavfi', '-i', 'testsrc=size=1280x720:rate=30:duration=4',
      '-f', 'lavfi', '-i', 'sine=frequency=523:sample_rate=48000:duration=4',
      '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '1000k',
      '-c:a', 'libopus', '-b:a', '96k',
      sampleWebm,
    ]);
  }

  // 4. sample_silent.mp4 — 3s, video-only no audio track
  const sampleSilent = join(FIXTURES_DIR, 'sample_silent.mp4');
  if (!existsSync(sampleSilent)) {
    runFfmpeg([
      '-f', 'lavfi', '-i', 'color=c=0x1e293b:size=640x360:rate=30:duration=3',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', '-an',
      '-movflags', '+faststart',
      sampleSilent,
    ]);
  }

  // 5. sample_clip_a.mp4 (16:9, 2s) & sample_clip_b.mp4 (9:16, 2s)
  const sampleClipA = join(FIXTURES_DIR, 'sample_clip_a.mp4');
  if (!existsSync(sampleClipA)) {
    runFfmpeg([
      '-f', 'lavfi', '-i', 'smptebars=size=640x360:rate=30:duration=2',
      '-f', 'lavfi', '-i', 'sine=frequency=330:sample_rate=48000:duration=2',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast',
      '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart',
      sampleClipA,
    ]);
  }

  const sampleClipB = join(FIXTURES_DIR, 'sample_clip_b.mp4');
  if (!existsSync(sampleClipB)) {
    runFfmpeg([
      '-f', 'lavfi', '-i', 'testsrc2=size=360x640:rate=30:duration=2',
      '-f', 'lavfi', '-i', 'sine=frequency=550:sample_rate=48000:duration=2',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast',
      '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart',
      sampleClipB,
    ]);
  }

  // 6. sample_corrupt.mp4 — truncated invalid bytes
  const sampleCorrupt = join(FIXTURES_DIR, 'sample_corrupt.mp4');
  writeFileSync(sampleCorrupt, Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0xff, 0xfe, 0x00, 0x01]));

  // Shared advanced fixtures are generated before parallel browser workers start.
  const advanced = [
    ['all-tools-music.wav', ['-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000:duration=1']],
    ['all-tools-photo.png', ['-f', 'lavfi', '-i', 'color=c=magenta:size=160x90', '-frames:v', '1']],
    ['pro-music.wav', ['-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000:duration=1']],
    ['pro-long.mp4', ['-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=24:duration=16.2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-g', '24', '-preset', 'ultrafast']],
  ];
  for (const [name, args] of advanced) {
    const output = join(FIXTURES_DIR, name);
    if (!existsSync(output)) runFfmpeg([...args, output]);
  }

  // Set the known MP4 fixture's track matrix directly: FFmpeg releases differ in
  // whether the legacy rotate metadata flag writes a display matrix during copy.
  const rotated = Buffer.from(readFileSync(sampleClipA));
  const tkhd = rotated.indexOf(Buffer.from('tkhd'));
  if (tkhd < 0) throw new Error('Rotation fixture has no track header');
  const matrixOffset = tkhd + 4 + (rotated[tkhd + 4] === 1 ? 52 : 40);
  [0, 65536, 0, -65536, 0, 0, 0, 0, 1073741824].forEach((value, index) => rotated.writeInt32BE(value, matrixOffset + index * 4));
  writeFileSync(join(FIXTURES_DIR, 'pro-rotated.mp4'), rotated);

  console.log('Synthetic test media fixtures ready.');
}

generateAll();
