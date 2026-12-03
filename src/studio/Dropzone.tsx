import React, { useEffect, useRef, useState } from 'react';
import { Upload, Loader2, ArrowUpRight, ShieldCheck, Smartphone, Sliders } from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';
import { TOOL_GROUPS, TOOL_REGISTRY, getToolMeta, type ToolGroupId } from './toolRegistry';
import { ToolMicroVisual } from './ToolMicroVisual';
import { HeroCardArc } from './HeroCardArc';
import type { ToolId } from '@/engine/types';

interface DropzoneProps {
  multiple?: boolean;
  compact?: boolean;
  isBusy?: boolean;
  onFilesSelected: (files: File[]) => void | Promise<void>;
}

export const Dropzone: React.FC<DropzoneProps> = ({
  multiple = false,
  compact = false,
  isBusy = false,
  onFilesSelected,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isGeneratingDemo, setGeneratingDemo] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<ToolGroupId | 'all'>('all');

  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const activeMeta = getToolMeta(activeTool);

  const handleSelectTool = (id: ToolId) => {
    setActiveTool(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (compact) return;
    let dragDepth = 0;
    const onDragEnter = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) {
        dragDepth += 1;
        setIsDragging(true);
      }
    };
    const onDragLeave = () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) setIsDragging(false);
    };
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepth = 0;
      setIsDragging(false);
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length > 0) onFilesSelected(files);
    };
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [compact, onFilesSelected]);

  const visibleTools =
    selectedGroup === 'all'
      ? TOOL_REGISTRY
      : TOOL_REGISTRY.filter((t) => t.group === selectedGroup);

  if (compact) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const files = Array.from(e.dataTransfer.files);
          if (files.length > 0) onFilesSelected(files);
        }}
        className="rounded-2xl studio-panel studio-dot-grid p-5 text-center transition"
        style={{
          borderColor: isDragging ? 'var(--accent-primary)' : 'var(--border-strong)',
          borderStyle: 'dashed',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          data-testid="file-input"
          accept="video/*,.mkv,.mov,.webm,.mp4,.m4v,.ts,.avi,.wmv,.flv,.3gp"
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) onFilesSelected(Array.from(e.target.files));
            e.target.value = '';
          }}
        />
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            data-ml-goal="add_more_videos_click"
            data-ml-goal-tool={activeTool}
            onClick={() => inputRef.current?.click()}
            className="electric-pill-btn inline-flex items-center gap-2 rounded-full pl-4 pr-2 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Add more videos</span>
            <span className="w-6 h-6 rounded-full bg-[#0B1220] text-[#FACC15] inline-flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            or drag and drop files here
          </span>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="studio-dropzone">
      <input
        ref={inputRef}
        type="file"
        data-testid="file-input"
        accept="video/*,.mkv,.mov,.webm,.mp4,.m4v,.ts,.avi,.wmv,.flv,.3gp"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFilesSelected(Array.from(e.target.files));
          e.target.value = '';
        }}
      />

      {/* Full-Viewport Frosted Drag Veil */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-[#04123D]/60 backdrop-blur-xl flex items-center justify-center p-6 pointer-events-none">
          <div className="rounded-[32px] px-10 py-12 bg-white/95 text-[#0B1220] text-center shadow-2xl border border-white max-w-sm w-full space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#FACC15] text-[#0B1220] mx-auto flex items-center justify-center shadow-lg">
              <Upload className="w-7 h-7" />
            </div>
            <div className="text-xl font-semibold tracking-tight">Drop your video here</div>
            <p className="text-xs text-slate-500">Opens instantly on your device</p>
          </div>
        </div>
      )}

      {/* Clear, Tactile Frosted Drag & Drop Box Right Inside the Sunlit Hero */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pb-4">
        <div
          data-ml-goal="choose_video_click"
          data-ml-goal-tool={activeTool}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('[data-testid="browse-file-btn"]')) return;
            inputRef.current?.click();
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className="rounded-[28px] p-6 sm:p-8 text-center cursor-pointer transition-all duration-200 hover:-translate-y-0.5"
          style={{
            background: 'rgba(255, 255, 255, 0.90)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: `2px dashed ${isDragging ? '#1D6CF6' : 'rgba(11, 18, 32, 0.18)'}`,
            boxShadow: '0 24px 56px -20px rgba(4, 18, 61, 0.32)',
            color: '#0B1220',
          }}
        >
          <div className="max-w-md mx-auto space-y-3.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
              <span>Selected tool: {activeMeta.name}</span>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight">
                {isBusy ? 'Opening your video...' : 'Drag and drop your video here'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                {activeMeta.tagline}
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                data-testid="browse-file-btn"
                data-ml-goal="choose_video_click"
                data-ml-goal-tool={activeTool}
                onClick={() => inputRef.current?.click()}
                className="electric-pill-btn inline-flex items-center gap-2.5 rounded-full pl-5 pr-2 py-2 text-sm font-semibold min-h-[46px] cursor-pointer"
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{multiple ? 'Choose Videos' : 'Choose Video'}</span>
                <span className="w-7 h-7 rounded-full bg-[#0B1220] text-[#FACC15] inline-flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              Works with MP4, MOV, MKV, WebM, AVI · Files never leave your device
            </p>
          </div>
        </div>
      </div>

      <div className="text-center pb-3">
        <button type="button" data-testid="try-demo-btn" disabled={isBusy || isGeneratingDemo} onClick={async () => {
          setGeneratingDemo(true);
          try {
            const { generateLocalDemoVideo } = await import('@/engine/demo-generator');
            await onFilesSelected([await generateLocalDemoVideo()]);
          } catch (error) { useStudioStore.getState().setError(error instanceof Error ? error.message : 'Could not create the demo on this device.'); }
          finally { setGeneratingDemo(false); }
        }} className="studio-control rounded-full px-4 py-2 min-h-[44px] text-xs cursor-pointer disabled:opacity-50">{isGeneratingDemo ? 'Creating a demo on your device…' : 'Try with a demo clip'}</button>
      </div>

      {/* 7 Clear, Plain-English 3D Visual Tool Cards */}
      <HeroCardArc onSelectTool={handleSelectTool} />

      {/* Designer 3-Step Visual Flow (Apple Editorial Craft) */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-14 pb-12">
        <div className="text-center mb-8">
          <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--accent-primary)' }}>
            Three easy steps
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] mt-1">
            Done in{' '}
            <span className="font-serif-editorial italic font-normal text-[1.15em]">seconds</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Drop your video',
              desc: 'Drag any MP4, MOV, MKV, or WebM from your computer or phone into the box above.',
              icon: <Upload className="w-4 h-4" />,
              tint: 'linear-gradient(155deg, #EFF6FF 0%, #FFFFFF 100%)',
              badgeBg: '#1D6CF6',
              badgeFg: '#FFFFFF',
            },
            {
              step: '02',
              title: 'Pick what you need',
              desc: 'Shrink file sizes, trim clips, blur private details, fix colors, boost audio, or grab photos.',
              icon: <Sliders className="w-4 h-4" />,
              tint: 'linear-gradient(155deg, #FEFCE8 0%, #FFFFFF 100%)',
              badgeBg: '#FACC15',
              badgeFg: '#0B1220',
            },
            {
              step: '03',
              title: 'Save right away',
              desc: 'Everything processes locally on your device. No sign up, no upload wait, no watermarks.',
              icon: <ShieldCheck className="w-4 h-4" />,
              tint: 'linear-gradient(155deg, #ECFDF5 0%, #FFFFFF 100%)',
              badgeBg: '#059669',
              badgeFg: '#FFFFFF',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="studio-bento-card rounded-[26px] p-6 flex flex-col justify-between gap-6 relative overflow-hidden"
              style={{ background: item.tint }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="w-10 h-10 rounded-2xl inline-flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: item.badgeBg, color: item.badgeFg }}
                >
                  {item.icon}
                </span>
                <span className="font-mono-tabular text-2xl font-bold tracking-tight opacity-15 text-[#0B1220]">
                  {item.step}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="text-base font-semibold tracking-tight text-[#0B1220]">{item.title}</div>
                <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filterable 30-Tool Studio Grid */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold tracking-[-0.02em]">All 30 free video tools</h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Click any tool to select it, then drop your video at the top.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedGroup('all')}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition"
              style={
                selectedGroup === 'all'
                  ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }
                  : { backgroundColor: 'var(--bg-control)', color: 'var(--text-secondary)' }
              }
            >
              All 30
            </button>
            {TOOL_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroup(g.id)}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition"
                style={
                  selectedGroup === g.id
                    ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }
                    : { backgroundColor: 'var(--bg-control)', color: 'var(--text-secondary)' }
                }
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleTools.map((tool) => {
            const isSelected = tool.id === activeTool;
            return (
              <button
                key={tool.id}
                type="button"
                data-ml-goal="tool_card_click"
                data-ml-goal-tool={tool.id}
                onClick={() => handleSelectTool(tool.id)}
                className="studio-bento-card rounded-2xl p-4 text-left cursor-pointer flex flex-col justify-between gap-3"
                style={
                  isSelected
                    ? {
                        borderColor: '#1D6CF6',
                        boxShadow: '0 0 0 1px #1D6CF6, 0 12px 28px -16px rgba(29, 108, 246, 0.35)',
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold tracking-tight">{tool.name}</span>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: tool.accent }}
                  />
                </div>
                <ToolMicroVisual toolId={tool.id} accent={tool.accent} />
                <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                  {tool.tagline}
                </p>
              </button>
            );
          })}
        </div>

        <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Nothing is uploaded
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="w-4 h-4 text-blue-500" />
            Works on iPhone, Mac, Windows &amp; Android
          </span>
        </div>
      </div>
    </div>
  );
};
