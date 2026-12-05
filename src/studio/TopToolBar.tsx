import React from 'react';
import {
  ShieldCheck,
  Sun,
  Moon,
  Keyboard,
  Search,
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
  Camera,
  Volume2,
  Repeat,
  Info,
  Rewind,
  Stamp,
  Sliders,
  Disc3,
  Eye,
  SunDim,
  SplitSquareHorizontal,
  FastForward,
  RectangleHorizontal,
  Gauge,
  ImagePlus,
  CircleDot,
  Square,
  AudioWaveform,
} from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';
import { TOOL_REGISTRY, getToolMeta } from './toolRegistry';
import { BeeLogo } from './BeeLogo';
import type { ToolId } from '@/engine/types';

export const TOOL_ICONS: Record<ToolId, React.ReactNode> = {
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
  'extract-frames': <Camera className="w-3.5 h-3.5" />,
  'volume-boost': <Volume2 className="w-3.5 h-3.5" />,
  'loop-video': <Repeat className="w-3.5 h-3.5" />,
  'video-inspector': <Info className="w-3.5 h-3.5" />,
  'reverse-video': <Rewind className="w-3.5 h-3.5" />,
  watermark: <Stamp className="w-3.5 h-3.5" />,
  'color-filter': <Sliders className="w-3.5 h-3.5" />,
  'replace-audio': <Disc3 className="w-3.5 h-3.5" />,
  'blur-video': <Eye className="w-3.5 h-3.5" />,
  'fade-video': <SunDim className="w-3.5 h-3.5" />,
  'split-video': <SplitSquareHorizontal className="w-3.5 h-3.5" />,
  timelapse: <FastForward className="w-3.5 h-3.5" />,
  letterbox: <RectangleHorizontal className="w-3.5 h-3.5" />,
  'change-fps': <Gauge className="w-3.5 h-3.5" />,
  'image-to-video': <ImagePlus className="w-3.5 h-3.5" />,
  vignette: <CircleDot className="w-3.5 h-3.5" />,
  'frame-video': <Square className="w-3.5 h-3.5" />,
  'normalize-audio': <AudioWaveform className="w-3.5 h-3.5" />,
};

interface TopToolBarProps {
  onOpenCommandPalette: () => void;
}

export const TopToolBar: React.FC<TopToolBarProps> = ({ onOpenCommandPalette }) => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const theme = useStudioStore((s) => s.theme);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const setShowPrivacyDrawer = useStudioStore((s) => s.setShowPrivacyDrawer);
  const setShowShortcutsModal = useStudioStore((s) => s.setShowShortcutsModal);

  const activeMeta = getToolMeta(activeTool);

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-xl"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="max-w-[1600px] mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/busybee-video"
            className="flex items-center gap-2 shrink-0 font-bold tracking-tight text-sm sm:text-base"
            style={{ color: 'var(--text-primary)' }}
          >
            <BeeLogo className="w-6 h-6" />
            <span>Busy Bee</span>
          </a>

          {/* Jellykit / ihatepdf style instant Command Palette Search */}
          <button
            type="button"
            data-testid="open-command-palette-btn"
            onClick={onOpenCommandPalette}
            className="hidden sm:inline-flex items-center justify-between gap-3 rounded-xl px-3 py-1.5 text-xs studio-control cursor-pointer min-w-[210px] md:min-w-[260px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span className="inline-flex items-center gap-2">
              <Search className="w-3.5 h-3.5" style={{ color: activeMeta.accent }} />
              <span>Search tools &amp; presets...</span>
            </span>
            <kbd className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded studio-panel">⌘K</kbd>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Search tools"
            className="sm:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl studio-control cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(event) => { event.currentTarget.focus(); setShowPrivacyDrawer(true); }}
            data-testid="privacy-verify-btn"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium min-h-[44px] sm:min-h-[34px] transition cursor-pointer"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.13)',
              color: 'var(--accent-emerald)',
              border: '1px solid rgba(16, 185, 129, 0.30)',
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">0 Bytes Uploaded — Verify</span>
            <span className="md:hidden">100% Local</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-xl studio-control cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark or light theme"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl studio-control cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Vibrant color-coded cross-tool switcher (preserves loaded file in memory) */}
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium min-h-[44px] sm:min-h-[34px] transition cursor-pointer shrink-0"
                style={
                  isActive
                    ? {
                        backgroundColor: tool.accent,
                        color: '#FFFFFF',
                        boxShadow: `0 4px 14px -3px ${tool.accent}88`,
                      }
                    : {
                        backgroundColor: 'transparent',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <span style={{ color: isActive ? '#FFFFFF' : tool.accent }}>
                  {TOOL_ICONS[tool.id]}
                </span>
                <span>{tool.shortName}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
