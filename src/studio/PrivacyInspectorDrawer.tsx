import React, { useEffect, useState, useRef } from 'react';
import { X, ShieldCheck, WifiOff, Cpu, HardDrive } from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';

export const PrivacyInspectorDrawer: React.FC = () => {
  const open = useStudioStore((s) => s.showPrivacyDrawer);
  const setOpen = useStudioStore((s) => s.setShowPrivacyDrawer);
  const profile = useStudioStore((s) => s.deviceProfile);

  const dialog = useRef<HTMLDialogElement>(null);
  const [externalRequests, setExternalRequests] = useState<number | null>(null);
  useEffect(() => {
    if (!open || !dialog.current) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current.showModal();
    return () => { dialog.current?.close(); previous?.focus(); };
  }, [open]);
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    try {
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const origin = window.location.origin;
      const external = entries.filter(e => {
        try { const u = new URL(e.name); return /^https?:$/.test(u.protocol) && u.origin !== origin; }
        catch { return false; }
      });
      setExternalRequests(external.length);
    } catch {
      setExternalRequests(null);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        setSwReady(Boolean(reg?.active));
      }).catch(() => setSwReady(false));
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialog}
      className="privacy-dialog"
      onCancel={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Privacy & device status"
      onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div
        className="w-full max-w-lg rounded-2xl p-5 sm:p-6 studio-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" style={{ color: 'var(--accent-emerald)' }} />
            <h2 className="text-base font-semibold">Privacy & device status</h2>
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
              <div className="font-medium">Observed external requests</div>
              <div className="font-mono-tabular text-xs mt-1" style={{ color: 'var(--accent-emerald)' }}>
                {externalRequests === null ? "Request information unavailable" : `${externalRequests} unrecognized external requests observed`}
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                Tools are designed to process files locally. This view reads browser resource entries; it cannot measure upload bodies or prove that no data was transmitted. This version does not include analytics scripts. Use DevTools → Network for a fuller inspection.
              </p>
            </div>
          </div>

          <div className="rounded-xl p-3.5 studio-control flex items-start gap-3">
            <WifiOff className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-cyan)' }} />
            <div>
              <div className="font-medium">Offline Airplane-Mode PWA Status</div>
              <div className="font-mono-tabular text-xs mt-1" style={{ color: 'var(--accent-cyan)' }}>
                {swReady ? 'Service worker active — offline assets may still be downloading' : 'Offline support not active yet'}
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
    </dialog>
  );
};
