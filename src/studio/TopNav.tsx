import React, { useState } from 'react';
import {
  Search,
  Sun,
  Moon,
  Menu,
  X,
  Minimize2,
  Scissors,
  RefreshCw,
  Smartphone,
  Music,
  VolumeX,
  Volume2,
  Crop,
  Film,
  Layers,
  RotateCw,
  Repeat,
  Camera,
  EyeOff,
  FileSearch,
  FolderArchive,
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
import { TOOL_REGISTRY } from './toolRegistry';
import { BeeLogo } from './BeeLogo';
import type { ToolId } from '@/engine/types';

export const TOOL_ICONS: Record<ToolId, React.ReactNode> = {
  compress: <Minimize2 className="w-3.5 h-3.5" />,
  trim: <Scissors className="w-3.5 h-3.5" />,
  convert: <RefreshCw className="w-3.5 h-3.5" />,
  'iphone-fix': <Smartphone className="w-3.5 h-3.5" />,
  'extract-audio': <Music className="w-3.5 h-3.5" />,
  'volume-boost': <Volume2 className="w-3.5 h-3.5" />,
  mute: <VolumeX className="w-3.5 h-3.5" />,
  'extract-frames': <Camera className="w-3.5 h-3.5" />,
  'resize-crop': <Crop className="w-3.5 h-3.5" />,
  gif: <Film className="w-3.5 h-3.5" />,
  merge: <Layers className="w-3.5 h-3.5" />,
  'loop-video': <Repeat className="w-3.5 h-3.5" />,
  'rotate-speed': <RotateCw className="w-3.5 h-3.5" />,
  'strip-metadata': <EyeOff className="w-3.5 h-3.5" />,
  'video-inspector': <FileSearch className="w-3.5 h-3.5" />,
  batch: <FolderArchive className="w-3.5 h-3.5" />,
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

interface TopNavProps {
  overHero: boolean;
  showToolRail: boolean;
  onOpenCommandPalette: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  overHero,
  showToolRail,
  onOpenCommandPalette,
}) => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const theme = useStudioStore((s) => s.theme);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const setShowPrivacyDrawer = useStudioStore((s) => s.setShowPrivacyDrawer);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id: ToolId) => {
    setActiveTool(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3.5 pb-2">
        <div
          className={`rounded-full px-3 sm:px-4 h-13 flex items-center justify-between gap-2 transition-all duration-200 ${
            overHero ? 'glass-nav-pill text-white' : 'glass-nav-solid'
          }`}
        >
          {/* Left: Sculpted Bee Logo + Busy Bee */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open tools menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full cursor-pointer"
              style={{
                backgroundColor: overHero ? 'rgba(255,255,255,0.12)' : 'var(--bg-control)',
              }}
            >
              <Menu className="w-4 h-4" />
            </button>
            <a
              href="/busybee-video"
              className="flex items-center gap-2.5 group"
              style={{ color: overHero ? '#FFFFFF' : 'var(--text-primary)' }}
            >
              <BeeLogo className="w-8 h-8 shrink-0 transition-transform duration-200 group-hover:scale-105" />
              <span className="font-semibold tracking-[-0.02em] text-[15px]">Busy Bee</span>
            </a>
          </div>

          {/* Center: Plain-English Quick Tool Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 text-[13px] font-medium"
          >
            {(
              [
                ['compress', 'Shrink'],
                ['trim', 'Trim'],
                ['convert', 'Convert'],
                ['resize-crop', 'Resize'],
                ['extract-audio', 'Audio'],
              ] as Array<[ToolId, string]>
            ).map(([id, label]) => {
              const active = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className="px-3 py-1.5 rounded-full transition cursor-pointer"
                  style={
                    overHero
                      ? {
                          backgroundColor: active ? 'rgba(255,255,255,0.22)' : 'transparent',
                          color: active ? '#FFFFFF' : 'rgba(255,255,255,0.85)',
                        }
                      : {
                          backgroundColor: active ? 'var(--bg-track)' : 'transparent',
                          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                        }
                  }
                >
                  {label}
                </button>
              );
            })}

            <button
              type="button"
              data-testid="open-command-palette-btn"
              onClick={onOpenCommandPalette}
              className="ml-1 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition cursor-pointer"
              style={
                overHero
                  ? {
                      backgroundColor: 'rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--bg-control)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <Search className="w-3.5 h-3.5" />
              <span>All 30 tools</span>
              <kbd className="font-mono-tabular text-[10px] opacity-75">⌘K</kbd>
            </button>
          </nav>

          {/* Right: Private Local Indicator + Theme Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Search all tools"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full cursor-pointer"
              style={{
                backgroundColor: overHero ? 'rgba(255,255,255,0.12)' : 'var(--bg-control)',
              }}
            >
              <Search className="w-4 h-4" />
            </button>

            <button type="button" data-testid="privacy-verify-btn-mobile" aria-label="Verify local privacy" onClick={() => setShowPrivacyDrawer(true)} className="sm:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full studio-control text-xs font-semibold">Private</button>

            <button
              type="button"
              data-testid="privacy-verify-btn"
              onClick={() => setShowPrivacyDrawer(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer"
              style={
                overHero
                  ? {
                      backgroundColor: 'rgba(255,255,255,0.14)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--bg-control)',
                      color: 'var(--text-primary)',
                    }
              }
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span>Private · No uploads</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full transition cursor-pointer"
              style={{
                backgroundColor: overHero ? 'rgba(255,255,255,0.14)' : 'var(--bg-control)',
                color: overHero ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Simple Horizontal Tool Bar when a video is loaded */}
      {showToolRail && (
        <div
          className="border-b backdrop-blur-xl"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 92%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {TOOL_REGISTRY.map((tool) => {
              const active = tool.id === activeTool;
              return (
                <button
                  key={tool.id}
                  type="button"
                  data-testid={`tool-tab-${tool.id}`}
                  onClick={() => handleSelect(tool.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--ink-bg)',
                          color: 'var(--ink-fg)',
                        }
                      : {
                          backgroundColor: 'var(--bg-control)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <span>{TOOL_ICONS[tool.id]}</span>
                  <span>{tool.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-[290px] max-w-[85vw] h-full p-4 overflow-y-auto shadow-2xl"
            style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--text-primary)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center gap-2 font-semibold text-sm">
                <BeeLogo className="w-7 h-7" />
                Busy Bee
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close tools menu"
                className="w-10 h-10 flex items-center justify-center rounded-full studio-control cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {TOOL_REGISTRY.map((tool) => {
                const active = tool.id === activeTool;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleSelect(tool.id)}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-left cursor-pointer"
                    style={
                      active
                        ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }
                        : { color: 'var(--text-secondary)' }
                    }
                  >
                    <span>{TOOL_ICONS[tool.id]}</span>
                    <span>{tool.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
