import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOOL_REGISTRY } from '../../src/studio/toolRegistry';

const fixture = (name: string) => join(process.cwd(), 'tests', 'fixtures', name);
const env = { ...process.env, PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}` };
interface StreamInfo { codec_type: string; width?: number; height?: number; codec_name?: string; sample_rate?: string; channels?: number }
interface MediaInfo { streams: StreamInfo[]; format: { duration?: string } }
const probe = (file: string): MediaInfo => JSON.parse(execFileSync('ffprobe', ['-v', 'quiet', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8', env }));
async function download(page: Page, testId: string) {
  const pending = page.waitForEvent('download');
  await page.getByTestId(testId).click();
  return (await (await pending).path())!;
}
function zipFiles(file: string) {
  const zip = readFileSync(file);
  const entries: string[] = [];
  for (let offset = 0; offset + 46 <= zip.length; offset++) {
    if (zip.readUInt32LE(offset) === 0x02014b50) {
      const length = zip.readUInt16LE(offset + 28);
      entries.push(zip.subarray(offset + 46, offset + 46 + length).toString());
    }
  }
  return entries;
}

test.describe('Every registered tool: open, configure, export, independently inspect', () => {
  for (const tool of TOOL_REGISTRY) {
    test(`${tool.id}: ${tool.name}`, async ({ page }) => {
      test.setTimeout(120_000);
      const pageErrors: string[] = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto(tool.slug, { waitUntil: 'networkidle' });
      const files = tool.supportsMultiFile
        ? [fixture('sample_clip_a.mp4'), fixture('sample_clip_b.mp4')]
        : fixture('sample_clip_a.mp4');
      await page.getByTestId('file-input').setInputFiles(files);
      if (tool.id === 'video-inspector') {
        const pending = page.waitForEvent('download');
        await page.getByRole('button', { name: 'Download JSON spec sheet' }).click();
        const specs = JSON.parse(readFileSync((await (await pending).path())!, 'utf8'));
        expect(specs.videoCodec).toBe('avc');
        expect(specs.width).toBe(640);
        expect(specs.audioTracks).toHaveLength(1);
        expect(specs.fps.fps).toBe(30);
        expect(pageErrors).toEqual([]);
        return;
      }
      if (tool.id === 'replace-audio' || tool.id === 'image-to-video') {
        await page.locator('input[type="file"][accept="audio/*"]').setInputFiles(fixture('all-tools-music.wav'));
      }
      if (tool.id === 'image-to-video') await page.locator('input[type="file"][accept="image/*"]').setInputFiles(fixture('all-tools-photo.png'));
      if (tool.id === 'batch') await page.getByRole('button', { name: 'Mute All', exact: true }).click();
      await expect(page.getByTestId('run-export-btn')).toBeEnabled();
      await page.getByTestId('run-export-btn').click();
      if (tool.id === 'batch') {
        await expect(page.getByTestId('download-batch-zip-btn')).toBeVisible({ timeout: 90_000 });
        expect(zipFiles(await download(page, 'download-batch-zip-btn'))).toHaveLength(2);
      } else {
        // A failure should surface immediately instead of waiting for a missing result card.
        await expect.poll(async () => await page.getByTestId('export-result-card').isVisible() || await page.getByTestId('studio-error-banner').isVisible(), { timeout: 90_000 }).toBe(true);
        await expect(page.getByTestId('studio-error-banner')).not.toBeVisible();
        await expect(page.getByTestId('export-result-card')).toBeVisible();
        const output = await download(page, 'download-output-btn');
        const bytes = readFileSync(output);
        expect(bytes.byteLength).toBeGreaterThan(100);
        if (tool.id === 'split-video') {
          const names = zipFiles(output);
          expect(names).toContain('segments.json');
          expect(names.some(name => name.endsWith('.mp4'))).toBe(true);
        } else {
          const info = probe(output);
          if (tool.id === 'extract-audio') {
            expect(info.streams.some(s => s.codec_type === 'audio')).toBe(true);
            expect(info.streams.some(s => s.codec_type === 'video')).toBe(false);
          } else if (tool.id === 'extract-frames') {
            expect(info.streams[0]).toMatchObject({ width: 640, height: 360 });
          } else {
            expect(info.streams.some(s => s.codec_type === 'video')).toBe(true);
            expect(Number(info.format.duration)).toBeGreaterThan(0);
            if (tool.id === 'mute' || tool.id === 'timelapse') expect(info.streams.some(s => s.codec_type === 'audio')).toBe(false);
            if (tool.id === 'timelapse') expect(Number(info.format.duration)).toBeCloseTo(0.25, 1);
            if (tool.id === 'merge') expect(Number(info.format.duration)).toBeGreaterThan(3.8);
            if (tool.id === 'image-to-video') expect(Number(info.format.duration)).toBeCloseTo(1, 1);
            if (tool.id === 'color-filter' || tool.id === 'watermark' || tool.id === 'fade-video') expect(info.streams.some(s => s.codec_type === 'audio')).toBe(true);
          }
        }
      }
      expect(pageErrors).toEqual([]);
    });
  }
});
