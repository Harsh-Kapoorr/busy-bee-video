import React from 'react';
import { X, Keyboard } from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';

const SHORTCUTS = [
  { keys: 'Space', desc: 'Play / Pause preview' },
  { keys: 'J / K / L', desc: 'Shuttle reverse / pause / forward' },
  { keys: '← / →', desc: 'Step backward / forward 1 frame' },
  { keys: 'Shift + ← / →', desc: 'Jump backward / forward 1 second' },
  { keys: 'I / O', desc: 'Set Trim In / Out point at playhead' },
  { keys: 'Cmd/Ctrl + Enter', desc: 'Start local export' },
  { keys: '?', desc: 'Toggle this shortcuts sheet' },
  { keys: 'Esc', desc: 'Close modal or reset preview zoom' },
];

export const KeyboardShortcutsModal: React.FC = () => {
  const open = useStudioStore((s) => s.showShortcutsModal);
  const setOpen = useStudioStore((s) => s.setShowShortcutsModal);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl p-5 studio-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="text-base font-semibold">Studio Keyboard Shortcuts</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close shortcuts"
            className="w-9 h-9 flex items-center justify-center rounded-lg studio-control cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="py-2.5 flex items-center justify-between gap-4 text-sm">
              <span style={{ color: 'var(--text-secondary)' }}>{s.desc}</span>
              <kbd className="font-mono-tabular text-xs px-2 py-1 rounded-md studio-control shrink-0">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
