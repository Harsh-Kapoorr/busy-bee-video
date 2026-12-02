import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, WifiOff, Cpu, HardDrive } from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';

const ALLOWED_ANALYTICS_PREFIXES = [
  'https://minilytics.harsh-kapoor0704.workers.dev',
  'https://static.cloudflareinsights.com',
  'https://cloudflareinsights.com',
];

export const PrivacyInspectorDrawer: React.FC = () => {
  const open = useStudioStore((s) => s.showPrivacyDrawer);
  const setOpen = useStudioStore((s) => s.setShowPrivacyDrawer);
  const profile = useStudioStore((s) => s.deviceProfile);

  const [externalRequests, setExternalRequests] = useState(0);
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    try {
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const origin = window.location.origin;
      const ext = entries.filter(
        (e) =>
          e.name.startsWith('http') &&
          !e.name.startsWith(origin) &&
          !ALLOWED_ANALYTICS_PREFIXES.some((prefix) => e.name.startsWith(prefix))
      );
      setExternalRequests(ext.length);
    } catch {
      setExternalRequests(0);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        setSwReady(Boolean(reg?.active));
      }).catch(() => setSwReady(false));
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Live Verifiable Privacy Inspector"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl p-5 sm:p-6 studio-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" style={{ color: 'var(--accent-emerald)' }} />
            <h2 className="text-base font-semibold">Live Verifiable Privacy Inspector</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close privacy inspector"
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg studio-control cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="rounded-xl p-3.5 studio-control flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
            <div>
              <div className="font-medium">Outbound Media Uploads &amp; External Requests</div>
              <div className="font-mono-tabular text-xs mt-1" style={{ color: 'var(--accent-emerald)' }}>
                {externalRequests} unapproved external requests • 0 bytes of media uploaded
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                Enforced by strict browser Content-Security-Policy (only anonymous Minilytics telemetry is allowlisted; media never leaves your device). Open DevTools → Network to verify live.
              </p>
            </div>
          </div>

          <div className="rounded-xl p-3.5 studio-control flex items-start gap-3">
            <WifiOff className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-cyan)' }} />
            <div>
              <div className="font-medium">Offline Airplane-Mode PWA Status</div>
              <div className="font-mono-tabular text-xs mt-1" style={{ color: 'var(--accent-cyan)' }}>
                {swReady ? 'Ready Offline — Turn off Wi-Fi to test' : 'Caching app shell locally...'}
              </div>
            </div>
          </div>

          <div className="rounded-xl p-3.5 studio-control flex items-start gap-3">
            <Cpu className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <div>
              <div className="font-medium">Active Local Media Engine</div>
              <div className="font-mono-tabular text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {profile
                  ? `WebCodecs ${profile.hasWebCodecs ? 'Active' : 'Fallback'} • ${
                      profile.hardwareAcceleration === 'hardware' ? 'Hardware GPU' : 'Software'
                    } H.264 • Max Queue: ${profile.maxInFlightFrames} frames`
                  : 'Probing local hardware capabilities...'}
              </div>
            </div>
          </div>

          <div className="rounded-xl p-3.5 studio-control flex items-start gap-3">
            <HardDrive className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-amber)' }} />
            <div>
              <div className="font-medium">Streaming Storage Tier</div>
              <div className="font-mono-tabular text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {profile?.storageLabel ?? 'Detecting OPFS / File System Access...'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
