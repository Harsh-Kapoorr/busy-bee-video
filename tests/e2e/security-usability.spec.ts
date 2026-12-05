import { test, expect } from '@playwright/test';
const BASE = '/busybee-video';
test('unresponsive regex workers time out without freezing the tool and recover on edit', async ({ page }) => {
  // Simulate one unresponsive request without replacing/caching the worker module itself.
  await page.addInitScript(() => {
    const NativeWorker=window.Worker;
    window.Worker=class extends NativeWorker {
      postMessage(message: unknown, options: Transferable[] | StructuredSerializeOptions = []) {
        if(typeof message === 'object' && message !== null && 'pattern' in message && message.pattern === '(a+)+$') return;
        if(Array.isArray(options)) super.postMessage(message,options);
        else super.postMessage(message,options);
      }
    };
  });
  await page.goto(`${BASE}/dev/regex-tester/`);
  const tool = page.getByTestId('suite-tool-regex-tester');
  await expect(tool.getByText('2 match(es) found')).toBeVisible();
  await tool.locator('textarea').fill('a'.repeat(80) + '!');
  await tool.getByPlaceholder('RegEx pattern').fill('(a+)+$');
  await expect(tool.getByRole('alert')).toContainText('took too long');
  await tool.getByPlaceholder('RegEx pattern').fill('a+');
  await expect(tool.getByText('1 match(es) found')).toBeVisible();
});
test('large text comparisons retain input and show a useful limit instead of exhausting memory', async ({ page }) => {
  await page.goto(`${BASE}/dev/text-diff-checker/`);
  const tool = page.getByTestId('suite-tool-text-diff-checker');
  await tool.locator('textarea').first().fill('a\n'.repeat(1200));
  await tool.locator('textarea').nth(1).fill('b\n'.repeat(1200));
  await expect(tool.getByRole('alert')).toContainText('Compare smaller sections');
  await expect(tool.locator('textarea').first()).toHaveValue('a\n'.repeat(1200));
});
test('privacy controls clear only chosen shortcut data without requiring an account', async ({ page }) => {
  await page.goto(`${BASE}/`);
  await page.evaluate(() => localStorage.setItem('busybee-tool-library', JSON.stringify({favorites:['compress'],recent:['trim']})));
  await page.goto(`${BASE}/privacy/`);
  await page.getByRole('button', {name:'Clear saved tools (1)'}).click();
  await expect(page.getByRole('status')).toContainText('shortcuts cleared');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('busybee-tool-library')!))).toEqual({favorites:[],recent:['trim']});
  await page.getByRole('button', {name:'Clear recent tools (1)'}).click();
  await expect(page.getByRole('status')).toContainText('history cleared');
});
test('privacy dialog traps focus and restores it when dismissed by Escape', async ({ page }) => {
  await page.goto(`${BASE}/compress-video/`);
  const trigger = page.getByTestId('privacy-verify-btn');
  await trigger.click();
  const dialog = page.getByRole('dialog', {name:'Privacy & device status'});
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});
test('malformed URL escapes show a useful error instead of throwing', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${BASE}/dev/base64-url-encoder/`);
  const tool = page.getByTestId('suite-tool-base64-url-encoder');
  await tool.getByRole('button', {name:'URL Encode/Decode',exact:true}).click();
  await tool.locator('textarea:not([readonly])').fill('%broken');
  await tool.getByRole('button', {name:'Decode',exact:true}).click();
  await expect(tool.locator('textarea[readonly]')).toHaveValue('Error: Invalid URL-encoded input');
  expect(errors).toEqual([]);
});
