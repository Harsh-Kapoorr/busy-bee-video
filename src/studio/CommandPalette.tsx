import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import { useStudioStore, type ToolPresetOverride } from '@/store/studioStore';
import { QUICK_ACTION_PRESETS, TOOL_REGISTRY } from './toolRegistry';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accent: string;
  preset: ToolPresetOverride;
  searchBlob: string;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const applyPreset = useStudioStore((s) => s.applyPreset);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items: PaletteItem[] = useMemo(() => {
    const toolItems: PaletteItem[] = TOOL_REGISTRY.map((t) => ({
      id: `tool-${t.id}`,
      title: t.name,
      subtitle: t.tagline,
      badge: t.visualChip,
      accent: t.accent,
      preset: { tool: t.id },
      searchBlob: `${t.name} ${t.shortName} ${t.tagline} ${t.keywords.join(' ')}`.toLowerCase(),
    }));

    const quickItems: PaletteItem[] = QUICK_ACTION_PRESETS.map((q) => ({
      id: `preset-${q.id}`,
      title: q.label,
      subtitle: `1-click preset • ${q.badge}`,
      badge: q.badge,
      accent: q.accent,
      preset: q.preset,
      searchBlob: `${q.label} ${q.badge} ${q.preset.tool}`.toLowerCase(),
    }));

    return [...quickItems, ...toolItems];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items.filter((it) => it.searchBlob.includes(q)).slice(0, 12);
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const choose = (item: PaletteItem) => {
    applyPreset(item.preset);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      choose(filtered[selectedIdx]!);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/65 backdrop-blur-sm p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Search tools and presets"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl studio-panel shadow-2xl overflow-hidden"
        style={{ borderColor: 'var(--border-strong)' }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div
          className="flex items-center gap-2.5 px-4 py-3 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--tool-accent)' }} />
          <input
            ref={inputRef}
            type="text"
            data-testid="command-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any tool or preset... (Discord, GIF, 9:16, GPS, MOV, MP3)"
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-8 h-8 flex items-center justify-center rounded-lg studio-control cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No matching tool or preset for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => choose(item)}
                  className="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--bg-control-hover)' : 'transparent',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.accent }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{item.title}</div>
                      <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="font-mono-tabular text-[11px] px-2 py-0.5 rounded-md font-medium"
                      style={{
                        backgroundColor: `${item.accent}22`,
                        color: item.accent,
                      }}
                    >
                      {item.badge}
                    </span>
                    {active && <ArrowRight className="w-3.5 h-3.5" style={{ color: item.accent }} />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[11px]"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <span>Switching tools keeps your loaded video in memory</span>
          <span className="font-mono-tabular">↑↓ Navigate • ↵ Select • Esc Close</span>
        </div>
      </div>
    </div>
  );
};
