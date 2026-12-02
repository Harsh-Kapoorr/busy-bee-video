import React, { useRef, useState } from 'react';
import { Upload, Sparkles, Lock, Loader2 } from 'lucide-react';

interface DropzoneProps {
  multiple?: boolean;
  onFilesSelected: (files: File[]) => void;
  isBusy?: boolean;
}

export const Dropzone: React.FC<DropzoneProps> = ({
  multiple = false,
  onFilesSelected,
  isBusy = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isGeneratingDemo, setIsGeneratingDemo] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFilesSelected(Array.from(list));
  };

  const handleTryDemo = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setDemoError(null);
    setIsGeneratingDemo(true);
    try {
      const { generateLocalDemoVideo } = await import('@/engine/demo-generator');
      const demoFile = await generateLocalDemoVideo();
      onFilesSelected([demoFile]);
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Could not synthesize demo clip.');
    } finally {
      setIsGeneratingDemo(false);
    }
  };

  return (
    <div
      data-testid="studio-dropzone"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      className="relative rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center transition cursor-pointer select-none"
      style={{
        backgroundColor: isDragOver
          ? 'rgba(99, 102, 241, 0.08)'
          : 'var(--bg-panel)',
        borderColor: isDragOver
          ? 'var(--accent-primary)'
          : 'var(--border-strong)',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        data-testid="file-input"
        multiple={multiple}
        accept="video/*,.mkv,.mov,.mp4,.webm,.m4v,.ts,.avi,.wmv,.flv,.3gp"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="mx-auto w-12 h-12 rounded-2xl flex items-center justify-center mb-4 studio-control">
        {isBusy ? (
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent-primary)' }} />
        ) : (
          <Upload className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
        )}
      </div>

      <h2 className="text-lg sm:text-xl font-semibold mb-1.5">
        {multiple ? 'Drop 2 or more videos here, or browse' : 'Drop a video here, or browse'}
      </h2>
      <p className="text-xs sm:text-sm max-w-md mx-auto mb-5" style={{ color: 'var(--text-secondary)' }}>
        MP4, MOV, MKV, WebM, M4V, TS, AVI, WMV, FLV • Instant local header inspection (4 GB+ ready)
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white min-h-[44px] cursor-pointer"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <Upload className="w-4 h-4" />
          <span>{multiple ? 'Select Videos' : 'Choose Video'}</span>
        </button>

        {!multiple && (
          <button
            type="button"
            data-testid="try-demo-btn"
            disabled={isGeneratingDemo}
            onClick={handleTryDemo}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium min-h-[44px] studio-control cursor-pointer disabled:opacity-60"
            style={{ color: 'var(--text-primary)' }}
          >
            {isGeneratingDemo ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-cyan)' }} />
            )}
            <span>{isGeneratingDemo ? 'Synthesizing 4s Demo...' : 'Try with Demo Clip'}</span>
          </button>
        )}
      </div>

      {demoError && (
        <p className="mt-3 text-xs" style={{ color: 'var(--accent-rose)' }}>
          {demoError}
        </p>
      )}

      <div className="mt-5 inline-flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        <Lock className="w-3 h-3" style={{ color: 'var(--accent-emerald)' }} />
        <span>Files never leave your browser • No account • No watermarks</span>
      </div>
    </div>
  );
};
