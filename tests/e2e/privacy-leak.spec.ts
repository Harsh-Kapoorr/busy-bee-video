import { test, expect } from '@playwright/test';
import { join } from 'node:path';

const FIXTURE = join(process.cwd(), 'tests', 'fixtures', 'sample_1080p_h264.mp4');
const MINILYTICS_ORIGIN = 'https://minilytics.harsh-kapoor0704.workers.dev';

test.describe('Zero-Leak Network Exfiltration & Strict CSP Audit', () => {
  test('emits 0 unapproved outbound requests, 0 unapproved POST/PUT/PATCH/DELETE, 0 WebSockets, 0 unapproved sendBeacon, 0 CSP violations', async ({
    page,
    baseURL,
  }) => {
    const allowedOrigin = new URL(baseURL || 'http://localhost:4321').origin;
    const externalRequests: string[] = [];
    const mutatingRequests: string[] = [];
    const webSockets: string[] = [];
    const cspViolations: string[] = [];

    await page.addInitScript(() => {
      const origBeacon = navigator.sendBeacon?.bind(navigator);
      (window as unknown as { __beaconCalls: string[] }).__beaconCalls = [];
      navigator.sendBeacon = ((url: string | URL, data?: BodyInit | null) => {
        (window as unknown as { __beaconCalls: string[] }).__beaconCalls.push(String(url));
        return origBeacon ? origBeacon(url, data) : false;
      }) as typeof navigator.sendBeacon;
    });

    page.on('request', (req) => {
      const url = req.url();
      const parsed = url.startsWith('http://') || url.startsWith('https://') ? new URL(url) : null;
      const isAllowedMinilytics = parsed?.origin === MINILYTICS_ORIGIN;
      if (parsed && parsed.origin !== allowedOrigin && !isAllowedMinilytics) {
        externalRequests.push(`${req.method()} ${url}`);
      }
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method().toUpperCase())) {
        const isAllowedMinilyticsEvent =
          req.method().toUpperCase() === 'POST' &&
          parsed?.origin === MINILYTICS_ORIGIN &&
          parsed.pathname === '/api/event' &&
          (req.postDataBuffer()?.byteLength ?? 0) < 4096;
        if (!isAllowedMinilyticsEvent) {
          mutatingRequests.push(`${req.method()} ${url}`);
        }
      }
    });

    page.on('websocket', (ws) => {
      webSockets.push(ws.url());
    });

    page.on('console', (msg) => {
      const text = msg.text();
      if (text.toLowerCase().includes('content security policy') || text.toLowerCase().includes('csp')) {
        cspViolations.push(text);
      }
    });

    await page.goto('/compress-video', { waitUntil: 'networkidle' });

    // Load video fixture
    await page.getByTestId('file-input').setInputFiles(FIXTURE);
    await expect(page.getByTestId('run-export-btn')).toBeEnabled();

    // Generate 3-second Before/After split preview
    await page.getByTestId('generate-preview-btn').click();
    await expect(page.getByTestId('split-preview-stage')).toBeVisible({ timeout: 30_000 });

    // Run full compression
    await page.getByTestId('compress-target-mb-input').fill('2');
    await page.getByTestId('run-export-btn').click();
    await expect(page.getByTestId('export-result-card')).toBeVisible({ timeout: 45_000 });

    // Trigger download
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('download-output-btn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('-compressed.mp4');

    // Open live Privacy Inspector drawer and verify 0 unapproved external requests
    await page.getByTestId('privacy-verify-btn').click();
    await expect(page.getByText('0 unapproved external requests • 0 bytes of media uploaded')).toBeVisible();

    const beaconCalls = (
      await page.evaluate(() => (window as unknown as { __beaconCalls: string[] }).__beaconCalls)
    ).filter((u) => !u.startsWith(`${MINILYTICS_ORIGIN}/api/event`));

    expect(externalRequests, `External requests detected: ${externalRequests.join(', ')}`).toEqual([]);
    expect(mutatingRequests, `Mutating HTTP requests detected: ${mutatingRequests.join(', ')}`).toEqual([]);
    expect(webSockets, `WebSocket connections detected: ${webSockets.join(', ')}`).toEqual([]);
    expect(beaconCalls, `sendBeacon calls detected: ${beaconCalls.join(', ')}`).toEqual([]);
    expect(cspViolations, `CSP violations detected: ${cspViolations.join(', ')}`).toEqual([]);
  });
});
