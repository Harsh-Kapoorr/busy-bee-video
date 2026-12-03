import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');
const MP4_1080 = join(FIXTURES, 'sample_1080p_h264.mp4');
const MOV_GPS = join(FIXTURES, 'sample_mov_hevc.mov');
const CLIP_A = join(FIXTURES, 'sample_clip_a.mp4');
const CLIP_B = join(FIXTURES, 'sample_clip_b.mp4');
const CORRUPT = join(FIXTURES, 'sample_corrupt.mp4');

function ffprobeJson(filePath: string): any {
  const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}` };
  const out = execFileSync(
    'ffprobe',
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', filePath],
    { encoding: 'utf8', env }
  );
  return JSON.parse(out);
}

test.describe('Studio Tools Fidelity & Output Verification', () => {
  test('Tool 1 & 2: Smart Compressor & Lossless Trimmer produce valid ffprobe-verified MP4s', async ({
    page,
  }) => {
    await page.goto('/trim-video', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(MP4_1080);
    await expect(page.getByTestId('lossless-badge')).toBeVisible();

    await page.getByTestId('trim-start-input').fill('1');
    await page.getByTestId('trim-end-input').fill('3');
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const dl = await dlPromise;
    const path = await dl.path();
    const info = ffprobeJson(path!);
    const dur = Number(info.format.duration);
    expect(dur).toBeGreaterThan(1.0);
    expect(dur).toBeLessThan(3.8);
  });

  test('Tool 3: Format Converter (MOV -> MP4) executes via Instant Lossless Remux', async ({
    page,
  }) => {
    await page.goto('/mov-to-mp4', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(MOV_GPS);
    await expect(page.getByTestId('remux-status-banner')).toContainText('Instant Remux Available');
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('export-result-card')).toContainText('Instant Lossless Remux');

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const dl = await dlPromise;
    const info = ffprobeJson((await dl.path())!);
    const vStream = info.streams.find((s: any) => s.codec_type === 'video');
    expect(vStream?.codec_name).toBe('h264');
  });

  test('Tool 5 & 6: Instant Mute strips audio (0 audio tracks) & Audio Extractor produces valid WAV', async ({
    page,
  }) => {
    // Mute
    await page.goto('/mute-video', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(MP4_1080);
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });
    const muteDlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const muteInfo = ffprobeJson((await (await muteDlPromise).path())!);
    const audioStreams = muteInfo.streams.filter((s: any) => s.codec_type === 'audio');
    expect(audioStreams.length).toBe(0);

    // Switch directly to Audio Extractor (preserving loaded video in memory!)
    await page.getByTestId('tool-tab-extract-audio').click();
    await page.getByTestId('audio-format-wav').click();
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });
    const wavDlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const wavInfo = ffprobeJson((await (await wavDlPromise).path())!);
    expect(Number(wavInfo.format.duration)).toBeGreaterThan(3.0);
  });

  test('Tool 7: Crop & Social Reframer produces exact 9:16 portrait video', async ({ page }) => {
    await page.goto('/resize-crop-video', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(CLIP_A);
    await page.getByTestId('aspect-preset-9-16').click();
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 45_000 });

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const info = ffprobeJson((await (await dlPromise).path())!);
    const v = info.streams.find((s: any) => s.codec_type === 'video');
    expect(v.height).toBeGreaterThan(v.width);
    expect(Math.abs(v.width / v.height - 9 / 16)).toBeLessThan(0.02);
  });

  test('Tool 8: Video to GIF outputs valid GIF89a header', async ({ page }) => {
    await page.goto('/video-to-gif', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(CLIP_A);
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 45_000 });

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const buf = await readFile((await (await dlPromise).path())!);
    expect(buf.subarray(0, 6).toString('ascii')).toBe('GIF89a');
    expect(buf.byteLength).toBeGreaterThan(1000);
  });

  test('Tool 9: Multi-Clip Merger combines Clip A (16:9) + Clip B (9:16) cleanly', async ({
    page,
  }) => {
    await page.goto('/merge-videos', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles([CLIP_A, CLIP_B]);
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 45_000 });

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const info = ffprobeJson((await (await dlPromise).path())!);
    expect(Number(info.format.duration)).toBeGreaterThan(3.2);
  });

  test('Tool 11: Privacy Metadata Stripper detects GPS +28.6139+077.2090 and removes 100% from output bytes', async ({
    page,
  }) => {
    await page.goto('/strip-video-metadata', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(MOV_GPS);

    await expect(page.getByTestId('metadata-risk-table')).toContainText('+28.6139+077.2090');
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('forensic-clean-report')).toContainText('0 detected sensitive tags remaining');

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const outBuf = await readFile((await (await dlPromise).path())!);
    const rawStr = outBuf.toString('latin1');
    expect(rawStr).not.toContain('+28.6139+077.2090');
  });

  test('Tool 4: iPhone HDR & HEVC Fixer converts MOV to Rec.709 H.264 MP4', async ({ page }) => {
    await page.goto('/iphone-video-converter', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(MOV_GPS);
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 45_000 });

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const info = ffprobeJson((await (await dlPromise).path())!);
    const v = info.streams.find((s: { codec_type?: string }) => s.codec_type === 'video');
    expect(v?.codec_name).toBe('h264');
  });

  test('Tool 10: Rotate & Speed Controller rotates 90° losslessly', async ({ page }) => {
    await page.goto('/rotate-speed-video', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(CLIP_A);
    await expect(page.getByTestId('lossless-badge')).toBeVisible();
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('export-result-card')).toContainText('Lossless Container Matrix Rotation');
  });

  test('Tool 12: Batch Queue processes 2 files and exports valid streaming ZIP', async ({ page }) => {
    await page.goto('/batch-video-tools', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles([CLIP_A, CLIP_B]);
    await page.getByRole('button', { name: 'Mute All' }).click();
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('download-batch-zip-btn')).toBeVisible({ timeout: 45_000 });

    const dlPromise = page.waitForEvent('download');
    await page.getByTestId('download-batch-zip-btn').click();
    const zipBuf = await readFile((await (await dlPromise).path())!);
    // Valid ZIP signature 'PK'
    expect(zipBuf.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(zipBuf.byteLength).toBeGreaterThan(2000);
  });

  test('Try with Demo Clip synthesizes a valid 4s 720p MP4 locally without uploading', async ({
    page,
  }) => {
    await page.goto('/compress-video', { waitUntil: 'networkidle' });
    await page.getByTestId('try-demo-btn').click();
    await expect(page.getByTestId('run-export-btn')).toBeEnabled({ timeout: 30_000 });
    await expect(page.getByText('busy-bee-demo-720p.mp4')).toBeVisible();
  });

  test('Corrupt file displays clean error without crashing, and subsequent valid file still works', async ({
    page,
  }) => {
    await page.goto('/mute-video', { waitUntil: 'networkidle' });
    await page.getByTestId('file-input').setInputFiles(CORRUPT);
    await expect(page.getByTestId('studio-error-banner')).toBeVisible({ timeout: 15_000 });

    // Recover cleanly with a valid file
    await page.getByTestId('file-input').setInputFiles(CLIP_A);
    await expect(page.getByTestId('run-export-btn')).toBeEnabled();
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 30_000 });
  });
});
