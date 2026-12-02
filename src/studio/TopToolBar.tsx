import React from 'react';
import {
  ShieldCheck,
  Sun,
  Moon,
  Keyboard,
  Minimize2,
  Scissors,
  RefreshCw,
  Smartphone,
  Music,
  VolumeX,
  Crop,
  Film,
  Layers,
  RotateCw,
  EyeOff,
  FolderArchive,
} from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';
import { TOOL_REGISTRY } from './toolRegistry';
import type { ToolId } from '@/engine/types';

const TOOL_ICONS: Record<ToolId, React.ReactNode> = {
  compress: <Minimize2 className="w-3.5 h-3.5" />,
  trim: <Scissors className="w-3.5 h-3.5" />,
  convert: <RefreshCw className="w-3.5 h-3.5" />,
  'iphone-fix': <Smartphone className="w-3.5 h-3.5" />,
  'extract-audio': <Music className="w-3.5 h-3.5" />,
  mute: <VolumeX className="w-3.5 h-3.5" />,
  'resize-crop': <Crop className="w-3.5 h-3.5" />,
  gif: <Film className="w-3.5 h-3.5" />,
  merge: <Layers className="w-3.5 h-3.5" />,
  'rotate-speed': <RotateCw className="w-3.5 h-3.5" />,
  'strip-metadata': <EyeOff className="w-3.5 h-3.5" />,
  batch: <FolderArchive className="w-3.5 h-3.5" />,
};

export const TopToolBar: React.FC = () => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const theme = useStudioStore((s) => s.theme);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const setShowPrivacyDrawer = useStudioStore((s) => s.setShowPrivacyDrawer);
  const setShowShortcutsModal = useStudioStore((s) => s.setShowShortcutsModal);

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 90%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="max-w-[1600px] mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
        <a
          href="/"
          className="flex items-center gap-2 shrink-0 font-semibold tracking-tight text-sm sm:text-base"
          style={{ color: 'var(--text-primary)' }}
        >
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs text-white"
            style={{ background: 'linear-gradient(135deg, #6366F1, #22D3EE)' }}
          >
            LC
          </span>
          <span>LocalCut</span>
        </a>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPrivacyDrawer(true)}
            data-testid="privacy-verify-btn"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium min-h-[44px] sm:min-h-[34px] transition cursor-pointer"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              color: 'var(--accent-emerald)',
              border: '1px solid rgba(16, 185, 129, 0.28)',
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">0 Bytes Uploaded — Verify</span>
            <span className="sm:hidden">100% Local</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-lg studio-control cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark or light theme"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg studio-control cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Horizontally scrollable cross-tool switcher (preserves loaded file in memory) */}
      <nav
        aria-label="Video studio tools"
        className="border-t overflow-x-auto no-scrollbar"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-1.5 flex items-center gap-1.5 min-w-max">
          {TOOL_REGISTRY.map((tool) => {
            const isActive = tool.id === activeTool;
            return (
              <button
                key={tool.id}
                type="button"
                data-testid={`tool-tab-${tool.id}`}
                onClick={() => setActiveTool(tool.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium min-h-[44px] sm:min-h-[34px] transition cursor-pointer shrink-0"
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                      }
                    : {
                        backgroundColor: 'transparent',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                {TOOL_ICONS[tool.id]}
                <span>{tool.shortName}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
