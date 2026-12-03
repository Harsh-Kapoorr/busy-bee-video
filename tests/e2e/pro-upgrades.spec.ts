import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
test.setTimeout(120_000);
const fixtures = join(process.cwd(), 'tests/fixtures');
const clip = join(fixtures, 'sample_clip_a.mp4');
const longClip = join(fixtures, 'pro-long.mp4');
const music = join(fixtures, 'pro-music.wav');
const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}` };
function ffmpeg(args: string[]) { return execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { env }); }
function probe(file: string) { return JSON.parse(execFileSync('ffprobe', ['-v', 'quiet', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8', env })); }
function videoHashes(file: string) { return JSON.parse(execFileSync('ffprobe', ['-v', 'quiet', '-select_streams', 'v:0', '-show_packets', '-show_data_hash', 'sha256', '-show_entries', 'packet=data_hash', '-of', 'json', file], { encoding: 'utf8', env })).packets.map((p: { data_hash: string }) => p.data_hash); }
async function open(page: Page, route: string, file = clip) {
  await page.goto(route, { waitUntil: 'networkidle' });
  await page.getByTestId('file-input').setInputFiles(file);
  await expect(page.getByTestId('run-export-btn')).toBeEnabled();
}
async function exportFile(page: Page) {
  await page.getByTestId('run-export-btn').click();
  await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 90_000 });
  const download = page.waitForEvent('download');
  await page.getByTestId('download-output-btn').click();
  return (await (await download).path())!;
}

test('audio normalization and gain preserve original compressed video packets', async ({ page }) => {
  for (const route of ['/normalize-audio', '/volume-booster']) {
    await open(page, route);
    const output = await exportFile(page);
    expect(videoHashes(output)).toEqual(videoHashes(clip));
    expect(probe(output).streams.some((s: { codec_type: string }) => s.codec_type === 'audio')).toBe(true);
    await expect(page.getByTestId('export-result-card')).toContainText('Original video quality preserved');
  }
});

test('music mixes both tracks and leaves compressed video unchanged', async ({ page }) => {
  await open(page, '/replace-audio');
  await page.locator('input[type="file"][accept="audio/*"]').setInputFiles(music);
  await page.getByTestId('keep-original-audio').check();
  const output = await exportFile(page);
  expect(videoHashes(output)).toEqual(videoHashes(clip));
  const pcm = ffmpeg(['-i', output, '-vn', '-ac', '1', '-ar', '48000', '-f', 'f32le', 'pipe:1']);
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
  function amplitude(hz: number) {
    let re = 0, im = 0;
    const count = 24000, start = 12000;
    for (let i = 0; i < count; i++) {
      const x = samples[start + i] || 0;
      re += x * Math.cos(2 * Math.PI * hz * i / 48000);
      im += x * Math.sin(2 * Math.PI * hz * i / 48000);
    }
    return 2 * Math.hypot(re, im) / count;
  }
  expect(amplitude(330)).toBeGreaterThan(0.06);
  expect(amplitude(880)).toBeGreaterThan(0.06);
});

test('frame-rate conversion writes a true 60fps cadence without changing duration', async ({ page }) => {
  await open(page, '/change-fps');
  await page.getByRole('button', { name: '60 fps', exact: true }).click();
  const output = await exportFile(page);
  const info = probe(output);
  const video = info.streams.find((s: { codec_type: string }) => s.codec_type === 'video');
  expect(Number(video.nb_frames)).toBe(120);
  expect(video.avg_frame_rate).toBe('60/1');
  expect(Number(info.format.duration)).toBeCloseTo(2, 1);
});

test('reverse retains a complete clip longer than 15 seconds', async ({ page }) => {
  await open(page, '/reverse-video', longClip);
  const output = await exportFile(page);
  expect(Number(probe(output).format.duration)).toBeCloseTo(Number(probe(longClip).format.duration), 1);
  const v = probe(output).streams.find((s: { codec_type: string }) => s.codec_type === 'video');
  expect(v.width).toBe(160);
  expect(v.height).toBe(90);
});

test('custom splitting includes all 21+ parts and a manifest', async ({ page }) => {
  await open(page, '/split-video', longClip);
  await page.getByRole('spinbutton', { name: 'Custom part length' }).fill('0.75');
  await page.getByLabel('Split precision').selectOption('accurate');
  const output = await exportFile(page);
  const zip = readFileSync(output);
  const names = [];
  for (let offset = 0; offset < zip.length - 46; offset++) {
    if (zip.readUInt32LE(offset) === 0x02014b50) {
      const length = zip.readUInt16LE(offset + 28);
      names.push(zip.subarray(offset + 46, offset + 46 + length).toString('utf8'));
    }
  }
  expect(names).toContain('segments.json');
  expect(names.filter(n => n.endsWith('.mp4'))).toHaveLength(Math.ceil(Number(probe(longClip).format.duration) / 0.75 - 1e-10));
});

test('saved settings persist without media and can be deleted', async ({ page }) => {
  await open(page, '/compress-video');
  await page.getByTestId('saved-presets').locator('summary').click();
  await page.getByLabel('Preset name', { exact: true }).fill('My free export');
  await page.getByRole('button', { name: 'Save current settings' }).click();
  const saved = await page.evaluate(() => localStorage.getItem('busybee-presets-v1'));
  expect(saved).toContain('My free export');
  expect(saved).not.toContain('sample_clip_a');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('file-input').setInputFiles(clip);
  await expect(page.getByTestId('run-export-btn')).toBeEnabled();
  await page.getByTestId('saved-presets').locator('summary').click();
  await page.getByLabel('Saved preset', { exact: true }).selectOption({ label: 'My free export' });
  await page.getByRole('button', { name: 'Apply preset' }).click();
  await expect(page.getByTestId('saved-presets')).toContainText('Preset applied');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('busybee-presets-v1'))).toBe('[]');
});

test('canceling reverse leaves no stale result and allows another export', async ({ page }) => {
  await open(page, '/reverse-video', longClip);
  await page.getByTestId('run-export-btn').click();
  await page.getByTestId('cancel-export-btn').click();
  await expect(page.getByTestId('run-export-btn')).toBeEnabled({ timeout: 20_000 });
  await expect(page.getByTestId('export-result-card')).not.toBeVisible();
  await page.getByTestId('tool-tab-mute').click();
  await exportFile(page);
});

test('compression verifies its byte ceiling in the actual downloaded file', async ({ page }) => {
  await open(page, '/compress-video', longClip);
  await page.getByTestId('compress-target-mb-input').fill('0.3');
  const output = await exportFile(page);
  expect(readFileSync(output).byteLength).toBeLessThanOrEqual(300000);
  await expect(page.getByTestId('verified-size')).toBeVisible();
});

test('privacy mask timing and opaque coverage are reflected in exported pixels', async ({ page }) => {
  await open(page, '/blur-video');
  await page.getByLabel('Privacy mask style').selectOption('solid');
  await page.getByLabel('Mask start', { exact: true }).fill('1');
  const output = await exportFile(page);
  const pixel = (t: string) => ffmpeg(['-ss', t, '-i', output, '-vf', 'format=rgb24,crop=1:1:200:120', '-frames:v', '1', '-f', 'rawvideo', 'pipe:1']);
  expect([...pixel('0.5')].some(v => v > 30)).toBe(true);
  expect([...pixel('1.5')].every(v => v < 12)).toBe(true);
});

test('tiny compression target cannot return an oversized successful export', async ({ page }) => {
  await open(page, '/compress-video', longClip);
  await page.getByTestId('compress-target-mb-input').fill('0.05');
  await page.getByTestId('run-export-btn').click();
  await expect.poll(async () => await page.getByTestId('export-result-card').isVisible() || await page.getByTestId('studio-error-banner').isVisible(), { timeout: 90_000 }).toBe(true);
  if (await page.getByTestId('export-result-card').isVisible()) {
    const download = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    expect(readFileSync((await (await download).path())!).byteLength).toBeLessThanOrEqual(50000);
  } else {
    await expect(page.getByTestId('studio-error-banner')).toContainText('smallest attempt');
    await expect(page.getByTestId('export-result-card')).not.toBeVisible();
  }
});

test('uploaded logo appears in both live preview and exported video', async ({ page }) => {
  const logo = join(fixtures, 'pro-logo.png');
  if (!existsSync(logo)) ffmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=magenta:size=32x32', '-frames:v', '1', logo]);
  await open(page, '/add-watermark', join(fixtures, 'sample_silent.mp4'));
  await page.getByTestId('watermark-logo-input').setInputFiles(logo);
  await expect(page.getByTestId('effect-preview')).toBeVisible();
  const output = await exportFile(page);
  const pixel = ffmpeg(['-ss', '1', '-i', output, '-vf', 'format=rgb24,crop=1:1:562:282', '-frames:v', '1', '-f', 'rawvideo', 'pipe:1']);
  expect(pixel[0]).toBeGreaterThan(170);
  expect(pixel[1]).toBeLessThan(50);
  expect(pixel[2]).toBeGreaterThan(170);
});

test('WAV export honors sample rate and mono downmix controls', async ({ page }) => {
  await open(page, '/extract-audio');
  await page.getByTestId('audio-format-wav').click();
  await page.getByLabel('Audio sample rate').selectOption('44100');
  await page.getByLabel('Audio channels').selectOption('1');
  const output = await exportFile(page);
  const audio = probe(output).streams.find((s: { codec_type: string }) => s.codec_type === 'audio');
  expect(Number(audio.sample_rate)).toBe(44100);
  expect(audio.channels).toBe(1);
});

test('looping a compatible silent clip copies every video packet', async ({ page }) => {
  const silent = join(fixtures, 'sample_silent.mp4');
  await open(page, '/loop-video', silent);
  const output = await exportFile(page);
  const sourceHashes = videoHashes(silent);
  expect(videoHashes(output)).toEqual([...sourceHashes, ...sourceHashes, ...sourceHashes]);
  await expect(page.getByTestId('export-result-card')).toContainText('Lossless join');
  expect(Number(probe(output).format.duration)).toBeCloseTo(9, 1);
});

test('contact sheet exports a timestamped PNG instead of a misleading ZIP label', async ({ page }) => {
  await open(page, '/extract-frames');
  await page.getByRole('button', { name: 'Timestamped contact sheet (PNG)', exact: true }).click();
  const output = await exportFile(page);
  expect(readFileSync(output).subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
  const image = probe(output).streams[0];
  expect(image.width).toBe(1280);
  expect(image.height).toBeGreaterThan(200);
});

test('animated WebP has a valid animation timeline and decodes its last frame', async ({ page }) => {
  await open(page, '/video-to-gif');
  await page.getByLabel('Animation format').selectOption('webp');
  const output = await exportFile(page);
  const bytes = readFileSync(output);
  expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
  expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
  let frames = 0, ms = 0;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const tag = bytes.subarray(offset, offset + 4).toString();
    const size = bytes.readUInt32LE(offset + 4);
    if (tag === 'ANMF') { frames++; ms += bytes.readUIntLE(offset + 20, 3); }
    offset += 8 + size + size % 2;
  }
  expect(frames).toBeGreaterThanOrEqual(30);
  expect(ms).toBeGreaterThanOrEqual(1990);
  expect(ms).toBeLessThan(2100);
  const decoded = await page.evaluate(async data => {
    type Decoder = { tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } }; decode: (options: { frameIndex: number }) => Promise<{ image: { displayWidth: number; close: () => void } }>; close: () => void };
    const NativeDecoder = (globalThis as unknown as { ImageDecoder: new (init: { type: string; data: Uint8Array }) => Decoder }).ImageDecoder;
    const decoder = new NativeDecoder({ type: 'image/webp', data: new Uint8Array(data) });
    try { await decoder.tracks.ready; const count = decoder.tracks.selectedTrack.frameCount; const { image } = await decoder.decode({ frameIndex: count - 1 }); const width = image.displayWidth; image.close(); return { count, width }; }
    finally { decoder.close(); }
  }, Array.from(bytes));
  expect(decoded.count).toBe(frames);
  expect(decoded.width).toBe(480);
});

test('2x speed retains the soundtrack and retimes it instead of silently muting', async ({ page }) => {
  await open(page, '/rotate-speed-video');
  await page.getByRole('button', { name: '0°', exact: true }).click();
  await page.getByRole('button', { name: '2×', exact: true }).click();
  const output = await exportFile(page);
  const info = probe(output);
  expect(info.streams.some((s: { codec_type: string }) => s.codec_type === 'audio')).toBe(true);
  expect(Number(info.format.duration)).toBeCloseTo(1, 1);
  const pcm = ffmpeg(['-i', output, '-vn', '-ac', '1', '-ar', '48000', '-f', 'f32le', 'pipe:1']);
  const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
  let re = 0, im = 0;
  for (let i = 0; i < 24000; i++) {
    const value = samples[4800 + i] || 0;
    re += value * Math.cos(2 * Math.PI * 660 * i / 48000);
    im += value * Math.sin(2 * Math.PI * 660 * i / 48000);
  }
  expect(2 * Math.hypot(re, im) / 24000).toBeGreaterThan(0.06);
});


test('container rotation preserves the existing orientation without double-applying it', async ({ page }) => {
  const source = join(fixtures, 'pro-rotated.mp4');
  const rotation = (file: string) => probe(file).streams.find((stream: { codec_type: string }) => stream.codec_type === 'video').side_data_list?.find((data: { rotation?: number }) => data.rotation !== undefined)?.rotation;
  await open(page, '/rotate-speed-video', source);
  await page.getByRole('button', { name: '0°', exact: true }).click();
  const output = await exportFile(page);
  expect(Math.abs(rotation(source))).toBe(90);
  expect(rotation(output)).toBe(rotation(source));
  expect(videoHashes(output)).toEqual(videoHashes(source));
});
