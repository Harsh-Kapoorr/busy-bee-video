import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import { SUITE_TOOLS } from '../../src/data/suite-tools';
const downloads: Record<string, RegExp> = {
  'merge-pdf': /^Merge \d+ PDFs/, 'split-pdf': /Extract Selected Pages/, 'compress-pdf': /^Download PDF$/,
  'pdf-to-image': /Download All/, 'images-to-pdf': /Create PDF/, 'reorder-rotate-pdf': /Export Organized PDF/,
  'watermark-pdf': /Apply Watermark/, 'sign-pdf': /Download Signed PDF/, 'extract-pdf-text': /Download .TXT/,
  'strip-pdf-metadata': /Strip All Metadata/, 'compress-image': /^Save$/, 'convert-image': /Convert & Download/,
  'resize-crop-image': /Download Resized PNG/, 'screenshot-studio': /Download Crisp PNG/, 'grid-slicer': /Slice & Download/,
  'strip-image-exif': /Strip All EXIF/, 'image-watermark': /Export Watermarked/, 'favicon-generator': /Download Complete Favicon/,
  'blur-redact-image': /Download Permanently Redacted/, 'tier-list-maker': /Export 2× PNG/, 'quadrant-maker': /Export 2× PNG/,
  'viral-post-studio': /^Export/, 'invoice-pdf-generator': /Download Vector Invoice/, 'media-kit-builder': /Download 1-Page Media Kit/,
  'proposal-pdf-generator': /Download Vector Proposal/, 'qr-code-generator': /Download Vector SVG/,
  'audio-trimmer': /Export Lossless 16-bit WAV/, 'audiogram-maker': /Render & Download Audiogram/, 'markdown-to-pdf': /Export Vector PDF/,
  'csv-cleaner': /Download CSV/,
};
for (const entry of SUITE_TOOLS) {
  test(`${entry.id}: a real input produces a usable primary result`, async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`/busybee-video/${entry.category}/${entry.slug}/`, { waitUntil: 'networkidle' });
    const tool = page.getByTestId(`suite-tool-${entry.id}`);
    if (await tool.locator('input[type=file]').count()) {
      await page.getByRole('button', { name: 'Try a sample', exact: true }).click();
      await expect(page.getByRole('status').first()).toContainText('ready');
    }
    if (entry.id === 'compress-pdf') await tool.getByRole('button', { name: 'Compress PDF', exact: true }).click();
    if (entry.id === 'compress-image') await tool.getByRole('button', { name: /^Compress .*Image/ }).click();
    if (entry.id === 'pdf-to-image') await tool.getByRole('button', { name: 'Render Pages', exact: true }).click();
    if (entry.id === 'sign-pdf') await tool.getByPlaceholder('Or type your name...').fill('Busy Bee Test');
    if (downloads[entry.id]) {
      const pending = page.waitForEvent('download');
      await tool.getByRole('button', { name: downloads[entry.id] }).click();
      const file = await pending; const bytes = await readFile((await file.path())!);
      expect(bytes.length).toBeGreaterThan(30);
      const filename = file.suggestedFilename();
      if (/\.pdf$/.test(filename)) expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(0);
      if (/\.png$/.test(filename)) expect(bytes.subarray(1, 4).toString()).toBe('PNG');
      if (/\.webp$/.test(filename)) expect(bytes.subarray(8,12).toString()).toBe('WEBP');
      if (/\.zip$/.test(filename)) expect(bytes.subarray(0, 2).toString()).toBe('PK');
      if (/\.wav$/.test(filename)) expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
      if (/\.webm$/.test(filename)) expect(bytes.subarray(0, 4).toString('hex')).toBe('1a45dfa3');
      if (/\.svg$/.test(filename)) expect(bytes.toString()).toContain('<svg');
    } else if (entry.category === 'finance') {
      const before = await tool.innerText(); const input = tool.locator('input[type=number]').first();
      await input.fill('12000'); await expect.poll(() => tool.innerText()).not.toBe(before);
    } else if (entry.id === 'color-palette-extractor') {
      await expect(tool.getByRole('button', {name:'Copy CSS Variables'})).toBeVisible();
      await expect(tool.getByRole('button', {name:/#[A-F0-9]{6}/}).first()).toBeVisible();
    } else if (entry.id === 'youtube-thumbnail-preview') {
      await expect(tool.getByAltText('Thumbnail preview').first()).toBeVisible();
    } else if (entry.id === 'thread-splitter') {
      await tool.locator('textarea').fill('Useful things. '.repeat(100));
      await expect(tool.getByText(/posts generated/)).toBeVisible();
      expect(await tool.getByRole('button', {name:'Copy',exact:true}).count()).toBeGreaterThan(1);
    } else if (entry.id === 'json-formatter') {
      await tool.locator('textarea:not([readonly])').fill('{"verified":42}');
      await tool.getByRole('button', {name:'Format (2 spaces)',exact:true}).click();
      await expect(tool.locator('textarea[readonly]')).toHaveValue(/"verified": 42/);
    } else if (entry.id === 'csv-json-converter') {
      await tool.locator('textarea:not([readonly])').fill('name,value\nBee,42');
      await tool.getByRole('button', {name:'CSV → JSON',exact:true}).click();
      await expect(tool.locator('textarea[readonly]')).toHaveValue(/Bee/);
    } else if (entry.id === 'yaml-json-converter') {
      await tool.locator('textarea:not([readonly])').fill('verified: 42');
      await tool.getByRole('button', {name:'YAML → JSON',exact:true}).click();
      await expect(tool.locator('textarea[readonly]')).toHaveValue(/"verified": 42/);
    } else if (entry.id === 'base64-url-encoder') {
      await tool.locator('textarea:not([readonly])').fill('Busy Bee');
      await tool.getByRole('button', {name:'Encode',exact:true}).click();
      await expect(tool.locator('textarea[readonly]')).toHaveValue('QnVzeSBCZWU=');
    } else if (entry.id === 'hash-uuid-generator') {
      await tool.getByRole('button', {name:'Hash Text',exact:true}).click();
      await expect(tool.getByText(/^[a-f0-9]{64}$/)).toBeVisible();
    } else if (entry.id === 'text-diff-checker') {
      await tool.locator('textarea').first().fill('old'); await tool.locator('textarea').nth(1).fill('new');
      await expect(tool.getByText('+1 added')).toBeVisible(); await expect(tool.getByText('-1 removed')).toBeVisible();
    } else if (entry.id === 'regex-tester') {
      await expect(tool.getByText('2 match(es) found')).toBeVisible();
    } else if (entry.id === 'jwt-decoder') {
      await expect(tool.getByText(/Busy Bee/).first()).toBeVisible();
    } else if (entry.id === 'cron-explainer') {
      await expect(tool.getByText('Next 5 local run timestamps:')).toBeVisible();
    } else throw new Error(`Missing primary workflow coverage for ${entry.id}`);
    expect(errors).toEqual([]);
  });
}
