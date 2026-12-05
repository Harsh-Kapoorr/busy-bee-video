import React, { useState } from 'react';
import {
  ShieldCheck,
  Sun,
  Moon,
  Keyboard,
  Search,
  Menu,
  X,
  ArrowUpRight,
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
import { TOOL_GROUPS, TOOL_REGISTRY, getToolMeta } from './toolRegistry';
import { BeeLogo } from './BeeLogo';
import type { ToolId } from '@/engine/types';

export const TOOL_ICONS: Record<ToolId, React.ReactNode> = {
  compress: <Minimize2 className="w-4 h-4" />,
  trim: <Scissors className="w-4 h-4" />,
  convert: <RefreshCw className="w-4 h-4" />,
  'iphone-fix': <Smartphone className="w-4 h-4" />,
  'extract-audio': <Music className="w-4 h-4" />,
  'volume-boost': <Volume2 className="w-4 h-4" />,
  mute: <VolumeX className="w-4 h-4" />,
  'extract-frames': <Camera className="w-4 h-4" />,
  'resize-crop': <Crop className="w-4 h-4" />,
  gif: <Film className="w-4 h-4" />,
  merge: <Layers className="w-4 h-4" />,
  'loop-video': <Repeat className="w-4 h-4" />,
  'rotate-speed': <RotateCw className="w-4 h-4" />,
  'strip-metadata': <EyeOff className="w-4 h-4" />,
  'video-inspector': <FileSearch className="w-4 h-4" />,
  batch: <FolderArchive className="w-4 h-4" />,
  'reverse-video': <Rewind className="w-4 h-4" />,
  watermark: <Stamp className="w-4 h-4" />,
  'color-filter': <Sliders className="w-4 h-4" />,
  'replace-audio': <Disc3 className="w-4 h-4" />,
  'blur-video': <Eye className="w-4 h-4" />,
  'fade-video': <SunDim className="w-4 h-4" />,
  'split-video': <SplitSquareHorizontal className="w-4 h-4" />,
  timelapse: <FastForward className="w-4 h-4" />,
  letterbox: <RectangleHorizontal className="w-4 h-4" />,
  'change-fps': <Gauge className="w-4 h-4" />,
  'image-to-video': <ImagePlus className="w-4 h-4" />,
  vignette: <CircleDot className="w-4 h-4" />,
  'frame-video': <Square className="w-4 h-4" />,
  'normalize-audio': <AudioWaveform className="w-4 h-4" />,
};

interface SidebarNavProps {
  onOpenCommandPalette: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({ onOpenCommandPalette }) => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const theme = useStudioStore((s) => s.theme);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const setShowPrivacyDrawer = useStudioStore((s) => s.setShowPrivacyDrawer);
  const setShowShortcutsModal = useStudioStore((s) => s.setShowShortcutsModal);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeMeta = getToolMeta(activeTool);

  const handleSelectTool = (id: ToolId) => {
    setActiveTool(id);
    setMobileMenuOpen(false);
  };

  const renderToolGroups = () => (
    <div className="space-y-4">
      {TOOL_GROUPS.map((group) => {
        const groupTools = TOOL_REGISTRY.filter((t) => t.group === group.id);
        return (
          <div key={group.id}>
            <div className="px-2.5 mb-1 flex items-center gap-2">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: group.color }}
              />
              <span
                className="text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                {group.label}
              </span>
            </div>
            <div className="space-y-0.5">
              {groupTools.map((tool) => {
                const isActive = tool.id === activeTool;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    data-testid={`tool-tab-${tool.id}`}
                    onClick={() => handleSelectTool(tool.id)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium min-h-[34px] transition cursor-pointer text-left"
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--bg-panel)',
                            color: 'var(--text-primary)',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.06), 0 0 0 1px var(--border-subtle)',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <span
                      className="shrink-0"
                      style={{ color: isActive ? tool.accent : 'var(--text-muted)' }}
                    >
                      {TOOL_ICONS[tool.id]}
                    </span>
                    <span className="truncate">{tool.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Desktop & iPad Landscape: Busy Bee 248px Left App Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 border-r sticky top-0 h-dvh select-none"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Busy Bee Brand Header */}
        <div className="px-4 pt-4 pb-3 flex items-center">
          <a
            href="/busybee-video"
            className="flex items-center gap-2.5 group"
            style={{ color: 'var(--text-primary)' }}
          >
            <BeeLogo className="w-7 h-7 shrink-0" />
            <span className="font-bold tracking-tight text-[16px]">Busy Bee</span>
          </a>
        </div>

        {/* Instant Cmd+K Search Bar */}
        <div className="px-3 pb-3">
          <button
            type="button"
            data-testid="open-command-palette-btn"
            onClick={onOpenCommandPalette}
            className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs studio-panel cursor-pointer transition hover:border-[var(--border-strong)]"
            style={{ color: 'var(--text-muted)' }}
          >
            <span className="inline-flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              <span>Search 20 tools...</span>
            </span>
            <kbd
              className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded"
              style={{ backgroundColor: 'var(--bg-track)', color: 'var(--text-secondary)' }}
            >
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Grouped 16 Tools List */}
        <nav aria-label="Busy Bee tools" className="flex-1 overflow-y-auto px-2.5 py-1">
          {renderToolGroups()}
        </nav>

        {/* DEmotion Main Website Promo Card + Privacy & Theme Footer */}
        <div
          className="p-3 border-t space-y-2.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div
            className="rounded-xl p-3 space-y-2"
            style={{
              background: 'linear-gradient(145deg, #151515 0%, #1E1913 100%)',
              border: '1px solid #2A251F',
              color: '#FAF9F6',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#FBBF24' }}>
                DEmotion Suite
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" style={{ color: '#FBBF24' }} />
            </div>
            <a
              href="https://trydemotion.com"
              target="_blank"
              rel="noopener noreferrer"
              className="block group"
            >
              <div className="text-xs font-semibold text-white group-hover:underline">AI Animation Gen</div>
              <p className="text-[11px] leading-snug mt-0.5" style={{ color: '#A8A29E' }}>
                Generate AE &amp; Premiere motion graphics with AI.
              </p>
            </a>
            <a
              href={'https://trydemotion.com' + '/autocaptions'}
              target="_blank"
              rel="noopener noreferrer"
              className="block pt-1.5 border-t group"
              style={{ borderColor: 'rgba(255,255,255,0.08)' }}
            >
              <div className="text-xs font-semibold text-white group-hover:underline">Auto Captions →</div>
              <p className="text-[11px] leading-snug mt-0.5" style={{ color: '#A8A29E' }}>
                Animated word-level captions in 1 click.
              </p>
            </a>
          </div>

          <button
            type="button"
            data-testid="privacy-verify-btn"
            onClick={(event) => { event.currentTarget.focus(); setShowPrivacyDrawer(true); }}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium studio-panel cursor-pointer transition hover:border-[var(--border-strong)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>0 B uploaded</span>
            </span>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Verify
            </span>
          </button>

          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => setShowShortcutsModal(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs studio-control cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Shortcuts</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-9 h-8 rounded-lg studio-control cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile & Portrait Tablet: Clean Single-Row Top Bar */}
      <header
        className="lg:hidden sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 92%, transparent)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="px-3 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open tools menu"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg studio-control cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a href="/busybee-video" className="inline-flex items-center gap-1.5 font-bold tracking-tight text-sm truncate">
              <BeeLogo className="w-6 h-6 shrink-0" />
              <span>Busy Bee</span>
            </a>
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-md truncate max-w-[100px]"
              style={{ backgroundColor: 'var(--bg-track)', color: 'var(--text-secondary)' }}
            >
              {activeMeta.shortName}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Search tools"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg studio-control cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-testid="privacy-verify-btn-mobile"
              onClick={(event) => { event.currentTarget.focus(); setShowPrivacyDrawer(true); }}
              className="inline-flex items-center gap-1.5 px-2.5 min-h-[44px] rounded-lg studio-panel text-xs font-medium cursor-pointer"
              style={{ color: 'var(--accent-emerald)' }}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">0 B uploaded</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg studio-control cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Tool Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/40 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[285px] max-w-[85vw] h-full p-4 overflow-y-auto shadow-2xl border-r flex flex-col justify-between gap-4"
            style={{
              backgroundColor: 'var(--bg-sidebar)',
              borderColor: 'var(--border-subtle)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-2 font-bold text-sm">
                  <BeeLogo className="w-6 h-6" />
                  Busy Bee (20 Tools)
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close tools menu"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg studio-control cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderToolGroups()}
            </div>

            <a
              href="https://trydemotion.com"
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl p-3 studio-panel"
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Visit DEmotion (trydemotion.com)</span>
                <ArrowUpRight className="w-3.5 h-3.5" style={{ color: '#D97706' }} />
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Pro plugins for After Effects &amp; Premiere Pro.
              </p>
            </a>
          </div>
        </div>
      )}
    </>
  );
};
