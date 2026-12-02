import React from 'react';
import type { ToolId } from '@/engine/types';

export const ToolMicroVisual: React.FC<{ toolId: ToolId; accent: string }> = ({
  toolId,
  accent,
}) => {
  switch (toolId) {
    case 'compress':
      return (
        <div className="flex items-center gap-2 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)] text-[var(--text-secondary)]">
            42 MB
          </span>
          <span className="text-[var(--text-muted)]">→</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            9.8 MB
          </span>
        </div>
      );
    case 'convert':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">.MOV</span>
          <span style={{ color: accent }}>→</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            .MP4
          </span>
        </div>
      );
    case 'iphone-fix':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)] text-[var(--text-muted)]">10-bit HDR</span>
          <span style={{ color: accent }}>→</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            Rec.709
          </span>
        </div>
      );
    case 'trim':
      return (
        <div className="flex items-center gap-1 w-28 h-5 px-1 rounded bg-[var(--bg-track)]">
          <span className="w-3 h-3 rounded-xs bg-[var(--border-strong)] opacity-50" />
          <span className="flex-1 h-3 rounded-xs border-x-2" style={{ borderColor: accent, backgroundColor: `${accent}22` }} />
          <span className="w-4 h-3 rounded-xs bg-[var(--border-strong)] opacity-50" />
        </div>
      );
    case 'resize-crop':
      return (
        <div className="flex items-center gap-2">
          <span className="w-7 h-4 rounded-xs border border-[var(--border-strong)] bg-[var(--bg-track)]" />
          <span className="text-[11px] text-[var(--text-muted)]">→</span>
          <span className="w-4 h-6 rounded-xs border-2" style={{ borderColor: accent, backgroundColor: `${accent}14` }} />
        </div>
      );
    case 'rotate-speed':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">90°</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            2.0×
          </span>
        </div>
      );
    case 'merge':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[10px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">A</span>
          <span className="text-[var(--text-muted)]">+</span>
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">B</span>
          <span style={{ color: accent }}>→</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            AB
          </span>
        </div>
      );
    case 'loop-video':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">3s</span>
          <span style={{ color: accent }}>× 3</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            9s loop
          </span>
        </div>
      );
    case 'extract-audio':
      return (
        <div className="flex items-end gap-0.5 h-5 px-1">
          {[40, 80, 55, 100, 70, 90, 45, 65].map((h, i) => (
            <span
              key={i}
              className="w-1 rounded-full"
              style={{ height: `${h}%`, backgroundColor: i % 2 === 0 ? accent : 'var(--border-strong)' }}
            />
          ))}
        </div>
      );
    case 'volume-boost':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">100%</span>
          <span style={{ color: accent }}>→</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            +12 dB
          </span>
        </div>
      );
    case 'mute':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)] line-through text-[var(--text-muted)]">Audio</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            0 dB
          </span>
        </div>
      );
    case 'extract-frames':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            PNG
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">Full-Res Still</span>
        </div>
      );
    case 'gif':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            GIF89a
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">256 colors</span>
        </div>
      );
    case 'strip-metadata':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)] line-through text-[var(--text-muted)]">GPS</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            0 tags
          </span>
        </div>
      );
    case 'video-inspector':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            AVC · 29.97
          </span>
        </div>
      );
    case 'batch':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">25 files</span>
          <span style={{ color: accent }}>→</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            .ZIP
          </span>
        </div>
      );
    case 'reverse-video':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">▶</span>
          <span style={{ color: accent }}>⇄</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            ◀ Boom
          </span>
        </div>
      );
    case 'watermark':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            @handle
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">Brand Stamp</span>
        </div>
      );
    case 'color-filter':
      return (
        <div className="flex items-center gap-1">
          {['#D97706', '#2563EB', '#111111', '#059669'].map((c) => (
            <span key={c} className="w-3 h-3 rounded-full" style={{ backgroundColor: c }} />
          ))}
          <span className="text-[10px] font-mono-tabular ml-1" style={{ color: accent }}>
            LUT
          </span>
        </div>
      );
    case 'replace-audio':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">MP4</span>
          <span style={{ color: accent }}>+</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            MP3
          </span>
        </div>
      );
    case 'blur-video':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-2 py-0.5 rounded blur-[1.5px] bg-[var(--bg-track)]">Face</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            Hidden
          </span>
        </div>
      );
    case 'fade-video':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[11px]">
          <span className="w-6 h-3 rounded-xs bg-gradient-to-r from-black to-transparent" />
          <span style={{ color: accent }}>Fade</span>
          <span className="w-6 h-3 rounded-xs bg-gradient-to-l from-black to-transparent" />
        </div>
      );
    case 'split-video':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[10px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">15s</span>
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">15s</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            ZIP
          </span>
        </div>
      );
    case 'timelapse':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">10m</span>
          <span style={{ color: accent }}>→</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            16×
          </span>
        </div>
      );
    case 'letterbox':
      return (
        <div className="w-16 h-6 rounded-xs border-y-[5px] border-black bg-[var(--bg-track)] flex items-center justify-center text-[9px] font-mono-tabular">
          2.39:1
        </div>
      );
    case 'change-fps':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            24 · 60 FPS
          </span>
        </div>
      );
    case 'image-to-video':
      return (
        <div className="flex items-center gap-1 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-track)]">JPG</span>
          <span style={{ color: accent }}>+</span>
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            MP3
          </span>
        </div>
      );
    case 'vignette':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="w-8 h-5 rounded-xs bg-[radial-gradient(circle,transparent_30%,#000_100%)] border border-[var(--border-strong)]" />
          <span className="text-[10px]" style={{ color: accent }}>Lens</span>
        </div>
      );
    case 'frame-video':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="w-8 h-5 rounded-md border-[3px] border-[var(--text-primary)] bg-[var(--bg-track)]" />
          <span className="text-[10px]" style={{ color: accent }}>Border</span>
        </div>
      );
    case 'normalize-audio':
      return (
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${accent}18`, color: accent }}>
            Auto -1 dB
          </span>
        </div>
      );
  }
};
