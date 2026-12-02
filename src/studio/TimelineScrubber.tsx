import React, { useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';
import { formatTimecode } from './formatters';

interface TimelineScrubberProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = ({ videoRef }) => {
  const probe = useStudioStore((s) => s.probe);
  const thumbnails = useStudioStore((s) => s.thumbnails);
  const currentTime = useStudioStore((s) => s.currentTime);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const activeTool = useStudioStore((s) => s.activeTool);
  const trim = useStudioStore((s) => s.trim);
  const gif = useStudioStore((s) => s.gif);
  const updateTrim = useStudioStore((s) => s.updateTrim);
  const updateGif = useStudioStore((s) => s.updateGif);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<'playhead' | 'in' | 'out' | null>(null);

  if (!probe || probe.duration <= 0) return null;

  const duration = probe.duration;
  const fps = probe.fps.fps || 30;
  const showRangeHandles = activeTool === 'trim' || activeTool === 'gif';
  const rangeStart = activeTool === 'gif' ? gif.startSec : trim.startSec;
  const rangeEnd = activeTool === 'gif' ? gif.endSec : trim.endSec;

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(duration, sec));
    setCurrentTime(clamped);
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const stepFrame = (deltaFrames: number) => {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    seekTo(currentTime + deltaFrames / fps);
  };

  const setRangeStart = (val: number) => {
    const clamped = Number(Math.max(0, Math.min(rangeEnd - 0.1, val)).toFixed(2));
    if (activeTool === 'gif') updateGif({ startSec: clamped });
    else updateTrim({ startSec: clamped });
  };

  const setRangeEnd = (val: number) => {
    const clamped = Number(Math.max(rangeStart + 0.1, Math.min(duration, val)).toFixed(2));
    if (activeTool === 'gif') updateGif({ endSec: clamped });
    else updateTrim({ endSec: clamped });
  };

  const timeFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * duration;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const t = timeFromClientX(e.clientX);
    if (dragging === 'playhead') seekTo(t);
    else if (dragging === 'in') {
      setRangeStart(t);
      seekTo(t);
    } else if (dragging === 'out') {
      setRangeEnd(t);
      seekTo(t);
    }
  };

  const playheadPct = (currentTime / duration) * 100;
  const inPct = (rangeStart / duration) * 100;
  const outPct = (rangeEnd / duration) * 100;

  return (
    <div className="rounded-2xl studio-panel p-3.5 space-y-3">
      {/* Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => stepFrame(-1)}
            aria-label="Step back 1 frame"
            title="Step -1 frame (Left Arrow)"
            className="inline-flex items-center gap-1 px-2.5 min-h-[44px] sm:min-h-[36px] rounded-xl studio-control text-xs font-mono-tabular cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
            <span>-1f</span>
          </button>

          <button
            type="button"
            onClick={() => stepFrame(1)}
            aria-label="Step forward 1 frame"
            title="Step +1 frame (Right Arrow)"
            className="inline-flex items-center gap-1 px-2.5 min-h-[44px] sm:min-h-[36px] rounded-xl studio-control text-xs font-mono-tabular cursor-pointer"
          >
            <span>+1f</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="font-mono-tabular text-xs sm:text-sm font-medium">
          <span style={{ color: 'var(--accent-cyan)' }}>{formatTimecode(currentTime, fps)}</span>
          <span style={{ color: 'var(--text-muted)' }}> / {formatTimecode(duration, fps)}</span>
        </div>

        {showRangeHandles && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRangeStart(currentTime)}
              className="px-2.5 min-h-[44px] sm:min-h-[32px] rounded-lg studio-control text-xs font-mono-tabular cursor-pointer"
            >
              Set In (I)
            </button>
            <button
              type="button"
              onClick={() => setRangeEnd(currentTime)}
              className="px-2.5 min-h-[44px] sm:min-h-[32px] rounded-lg studio-control text-xs font-mono-tabular cursor-pointer"
            >
              Set Out (O)
            </button>
          </div>
        )}
      </div>

      {/* Filmstrip Scrubber Track */}
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging('playhead');
          seekTo(timeFromClientX(e.clientX));
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => setDragging(null)}
        onPointerCancel={() => setDragging(null)}
        className="relative h-14 rounded-xl overflow-visible select-none touch-none cursor-pointer studio-control"
      >
        {/* Thumbnail Filmstrip */}
        <div className="absolute inset-0 rounded-xl overflow-hidden flex">
          {thumbnails.length > 0 ? (
            thumbnails.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt=""
                draggable={false}
                className="h-full flex-1 object-cover opacity-80"
              />
            ))
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
              Timeline ({duration.toFixed(1)}s)
            </div>
          )}
        </div>

        {/* Selected Trim Range Overlay */}
        {showRangeHandles && (
          <>
            <div
              className="absolute top-0 bottom-0 bg-black/55 rounded-l-xl pointer-events-none"
              style={{ left: 0, width: `${inPct}%` }}
            />
            <div
              className="absolute top-0 bottom-0 bg-black/55 rounded-r-xl pointer-events-none"
              style={{ left: `${outPct}%`, right: 0 }}
            />
            <div
              className="absolute top-0 bottom-0 border-y-2 border-indigo-400 pointer-events-none"
              style={{ left: `${inPct}%`, width: `${Math.max(0, outPct - inPct)}%` }}
            />

            {/* In Handle */}
            <div
              role="slider"
              aria-label="Trim start handle"
              aria-valuenow={rangeStart}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('in');
              }}
              onPointerMove={onPointerMove}
              onPointerUp={() => setDragging(null)}
              className="absolute top-0 bottom-0 w-4 -ml-2 rounded-l-md bg-indigo-500 hover:bg-indigo-400 flex items-center justify-center cursor-ew-resize z-10"
              style={{ left: `${inPct}%` }}
            >
              <span className="w-0.5 h-5 bg-white rounded-full" />
            </div>

            {/* Out Handle */}
            <div
              role="slider"
              aria-label="Trim end handle"
              aria-valuenow={rangeEnd}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging('out');
              }}
              onPointerMove={onPointerMove}
              onPointerUp={() => setDragging(null)}
              className="absolute top-0 bottom-0 w-4 -ml-2 rounded-r-md bg-indigo-500 hover:bg-indigo-400 flex items-center justify-center cursor-ew-resize z-10"
              style={{ left: `${outPct}%` }}
            >
              <span className="w-0.5 h-5 bg-white rounded-full" />
            </div>
          </>
        )}

        {/* Playhead Needle + Floating Drag Magnifier Pill */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-cyan-400 pointer-events-none z-20"
          style={{ left: `${playheadPct}%` }}
        >
          <div className="w-3 h-3 -ml-[5px] -mt-1 rounded-full bg-cyan-400 shadow" />
          {dragging && (
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-1 rounded-md bg-slate-900 text-cyan-300 text-[11px] font-mono-tabular whitespace-nowrap shadow-lg border border-white/15">
              {formatTimecode(currentTime, fps)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
