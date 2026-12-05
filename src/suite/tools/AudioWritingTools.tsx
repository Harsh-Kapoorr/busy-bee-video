import React, { useEffect, useRef, useState } from 'react';
import { Upload, Play, Square, Download, Copy, Check } from 'lucide-react';
import { splitThread, wrapText } from '../lib/textProcessing';
import type { SuiteToolId } from '@/data/suite-tools';
import {
  copyText,
  downloadBlob,
  encodeWavSlice,
  fileToImage,
  loadPdfLib,
  sanitizeFilename,
} from '../suiteUtils';

// 29. WAVEFORM AUDIO TRIMMER
const AudioTrimmerTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [fadeIn, setFadeIn] = useState(0.5);
  const [fadeOut, setFadeOut] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);

  const loadAudio = async (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    const ac = new AudioContext();
    const decoded = await ac.decodeAudioData(await f.arrayBuffer());
    setBuffer(decoded);
    setStartSec(0);
    setEndSec(Number(decoded.duration.toFixed(2)));
    await ac.close();
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !buffer) return;
    const ctx = c.getContext('2d')!;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, w, h);

    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const selStart = (startSec / buffer.duration) * w;
    const selEnd = (endSec / buffer.duration) * w;

    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.fillRect(selStart, 0, Math.max(2, selEnd - selStart), h);

    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      for (let i = 0; i < step; i++) {
        const v = data[x * step + i] ?? 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.fillStyle = x >= selStart && x <= selEnd ? '#F59E0B' : '#475569';
      const y1 = ((1 + min) / 2) * h;
      const y2 = ((1 + max) / 2) * h;
      ctx.fillRect(x, y1, 1, Math.max(1, y2 - y1));
    }
  }, [buffer, startSec, endSec]);

  const togglePlay = () => {
    if (playing) {
      srcRef.current?.stop();
      ctxRef.current?.close();
      setPlaying(false);
      return;
    }
    if (!buffer) return;
    const ac = new AudioContext();
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.connect(ac.destination);
    src.onended = () => setPlaying(false);
    src.start(0, startSec, Math.max(0.05, endSec - startSec));
    ctxRef.current = ac;
    srcRef.current = src;
    setPlaying(true);
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept="audio/*" className="hidden" onChange={(e) => loadAudio(e.target.files?.[0])} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? `${file.name} (${buffer ? `${buffer.duration.toFixed(1)}s` : 'decoding...'})` : 'Drop MP3, WAV, M4A, or OGG audio to trim'}</div>
      </label>

      {buffer && (
        <div className="space-y-4 rounded-2xl p-4 studio-panel text-xs">
          <canvas ref={canvasRef} width={840} height={140} className="w-full h-36 rounded-xl" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1"><span className="font-semibold">Start: {startSec.toFixed(2)}s</span><input type="range" min={0} max={Math.max(0, endSec - 0.1)} step={0.05} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className="w-full" /></label>
            <label className="space-y-1"><span className="font-semibold">End: {endSec.toFixed(2)}s</span><input type="range" min={Math.min(buffer.duration, startSec + 0.1)} max={buffer.duration} step={0.05} value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className="w-full" /></label>
            <label className="space-y-1"><span className="font-semibold">Fade In: {fadeIn}s</span><input type="range" min={0} max={5} step={0.25} value={fadeIn} onChange={(e) => setFadeIn(Number(e.target.value))} className="w-full" /></label>
            <label className="space-y-1"><span className="font-semibold">Fade Out: {fadeOut}s</span><input type="range" min={0} max={5} step={0.25} value={fadeOut} onChange={(e) => setFadeOut(Number(e.target.value))} className="w-full" /></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={togglePlay} className="px-4 py-2.5 rounded-xl font-semibold studio-control inline-flex items-center gap-1.5 cursor-pointer">
              {playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Stop Preview' : `Play Selection (${(endSec - startSec).toFixed(1)}s)`}
            </button>
            <button
              type="button"
              onClick={() => {
                const wav = encodeWavSlice(buffer, startSec, endSec, fadeIn, fadeOut);
                downloadBlob(wav, `${sanitizeFilename((file?.name ?? 'audio').replace(/\.[^.]+$/, ''))}-trimmed.wav`);
              }}
              className="flex-1 py-2.5 rounded-xl font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
            >
              <Download className="w-4 h-4" /> Export Lossless 16-bit WAV
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// 30. ANIMATED AUDIOGRAM MAKER
const AudiogramMakerTool: React.FC = () => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverImg, setCoverImg] = useState<HTMLImageElement | null>(null);
  const [title, setTitle] = useState('Episode 14 · Building Offline-First Tools');
  const [subtitle, setSubtitle] = useState('@busybee · Podcast Clip');
  const [accent, setAccent] = useState('#F59E0B');
  const [recording, setRecording] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const renderStaticPreview = (bars?: Uint8Array) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#090B10';
    ctx.fillRect(0, 0, c.width, c.height);

    if (coverImg) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(64, 64, 180, 180, 24);
      ctx.clip();
      ctx.drawImage(coverImg, 64, 64, 180, 180);
      ctx.restore();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px Inter, sans-serif';
    ctx.fillText(title.slice(0, 34), coverImg ? 270 : 64, 140);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(subtitle, coverImg ? 270 : 64, 184);

    const barCount = 42;
    const barW = (c.width - 128) / barCount;
    for (let i = 0; i < barCount; i++) {
      const mag = bars ? (bars[i * 2] ?? 20) / 255 : 0.25 + 0.55 * Math.abs(Math.sin(i * 0.45));
      const bh = Math.max(12, mag * 260);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(64 + i * barW, 560 - bh / 2, Math.max(4, barW - 6), bh, 6);
      ctx.fill();
    }
  };

  useEffect(() => { renderStaticPreview(); }, [title, subtitle, accent, coverImg]);

  const handleRender = async () => {
    if (!audioFile || !canvasRef.current) return;
    if (typeof MediaRecorder === 'undefined' || typeof canvasRef.current.captureStream !== 'function') {
      throw new Error('This browser cannot record an audiogram. Try a recent Chrome, Firefox, or Safari version. Your audio is unchanged.');
    }
    setRecording(true);
    const ac = new AudioContext();
    let rafId = 0;
    let combined: MediaStream | undefined;
    try {
      const audioBuf = await ac.decodeAudioData(await audioFile.arrayBuffer());
      const src = ac.createBufferSource();
      src.buffer = audioBuf;
      const analyser = ac.createAnalyser();
      analyser.fftSize = 256;
      const dest = ac.createMediaStreamDestination();
      src.connect(analyser);
      analyser.connect(dest);

      const canvasStream = canvasRef.current.captureStream(30);
      combined = new MediaStream([...canvasStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const mimeType = ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error('This browser cannot record an audiogram. Try a recent Chrome, Firefox, or Safari version. Your audio is unchanged.');
      const recorder = new MediaRecorder(combined, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

      const done = new Promise<void>((resolve) => {
        recorder.onstop = () => {
          downloadBlob(new Blob(chunks, { type: mimeType }), `audiogram-busybee.${mimeType.startsWith('video/mp4') ? 'mp4' : 'webm'}`);
          resolve();
        };
      });

      const freq = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(freq);
        renderStaticPreview(freq);
        rafId = requestAnimationFrame(tick);
      };

      recorder.start();
      src.start();
      tick();

      const maxMs = Math.min(audioBuf.duration * 1000, 60000);
      await new Promise((r) => setTimeout(r, maxMs));
      cancelAnimationFrame(rafId);
      src.stop();
      recorder.stop();
      await done;
    } finally {
      cancelAnimationFrame(rafId);
      combined?.getTracks().forEach(track => track.stop());
      await ac.close();
      setRecording(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="space-y-3 rounded-2xl p-4 studio-panel text-xs">
        <label className="block rounded-xl border border-dashed p-3 text-center cursor-pointer studio-control font-semibold">
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)} />
          {audioFile ? `Audio: ${audioFile.name}` : '1. Drop Audio Clip (best under 60s)'}
        </label>
        <label className="block rounded-xl border border-dashed p-3 text-center cursor-pointer studio-control font-semibold">
          <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCoverImg(await fileToImage(f)); }} />
          {coverImg ? 'Cover Art Loaded (click to swap)' : '2. Optional Cover Artwork'}
        </label>
        <label className="block space-y-1"><span className="font-semibold">Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="block space-y-1"><span className="font-semibold">Subtitle / @Handle</span><input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="flex items-center gap-2"><span className="font-semibold">Waveform Color</span><input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-9 h-9 rounded cursor-pointer" /></label>
        <button type="button" disabled={!audioFile || recording} onClick={handleRender} className="w-full py-3 rounded-2xl text-sm font-semibold disabled:opacity-50 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          {recording ? 'Recording live audiogram...' : 'Render & Download Audiogram'}
        </button>
      </div>
      <div className="rounded-2xl p-4 studio-panel flex items-center justify-center bg-black/5">
        <canvas ref={canvasRef} width={720} height={720} className="w-full max-w-[360px] rounded-2xl shadow-lg" />
      </div>
    </div>
  );
};

// 31. THREAD SPLITTER
const ThreadSplitterTool: React.FC = () => {
  const [draft, setDraft] = useState('Building 78 free browser tools taught us one big lesson: speed and privacy beat bloated accounts every time.\n\nMost online converters force you to upload sensitive PDFs and wait in a queue. Modern browsers already have WebCodecs, Canvas 2D, and Web Crypto built in.\n\n---\n\nSo we packaged Video, PDF, Image, Creator Graphics, Audio, and Dev tools into one offline-first suite that runs at $0/month.');
  const [limit, setLimit] = useState(280);
  const [numbering, setNumbering] = useState(true);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const posts = splitThread(draft, limit, numbering);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="space-y-3 rounded-2xl p-4 studio-panel text-xs">
        <div className="flex flex-wrap gap-2 items-center">
          {([['X (280)', 280], ['Bluesky (300)', 300], ['Threads (500)', 500], ['LinkedIn (3000)', 3000]] as const).map(([label, lim]) => (
            <button key={label} type="button" onClick={() => setLimit(lim)} className="px-3 py-1.5 rounded-full font-semibold cursor-pointer" style={limit === lim ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>{label}</button>
          ))}
          <label className="ml-auto flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={numbering} onChange={(e) => setNumbering(e.target.checked)} /><span>1/N counter</span></label>
        </div>
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={12} placeholder="Paste long draft (use --- on its own line for forced breaks)..." className="w-full p-3 rounded-xl text-sm studio-control" />
      </div>

      <div className="space-y-2.5">
        <div className="text-xs font-mono-tabular opacity-75">{posts.length} posts generated · click any post to copy</div>
        {posts.map((post, i) => (
          <div key={i} className="rounded-2xl p-3.5 studio-panel space-y-2">
            <div className="text-sm whitespace-pre-wrap leading-relaxed">{post}</div>
            <div className="flex items-center justify-between text-[11px] font-mono-tabular">
              <span className={post.length > limit ? 'text-red-500 font-bold' : 'opacity-65'}>{post.length} / {limit} chars</span>
              <button type="button" onClick={async () => { await copyText(post); setCopiedIdx(i); setTimeout(() => setCopiedIdx(null), 1500); }} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg studio-control font-semibold cursor-pointer">
                {copiedIdx === i ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                {copiedIdx === i ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 32. MARKDOWN TO PDF & HTML
const MarkdownToPdfTool: React.FC = () => {
  const [md, setMd] = useState('# Busy Bee Product Spec\n\nEverything runs **locally** in your browser with zero uploads.\n\n## Core Principles\n- Instant startup with code-split studios\n- Verifiable zero-leak privacy\n- Crisp vector PDF & Retina PNG exports\n\n> Built for creators, students, and engineers.');

  const [pdfError, setPdfError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const wordCount = md.trim().split(/\s+/).filter(Boolean).length;
  const readMins = Math.max(1, Math.ceil(wordCount / 220));

  const toHtml = () => {
    const escaped = md.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const body = escaped
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n\n/g, '</p><p>');
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Document</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:740px;margin:48px auto;padding:0 20px;line-height:1.65;color:#111827}blockquote{border-left:3px solid #2563EB;margin:16px 0;padding:4px 16px;color:#4B5563}code{background:#F3F4F6;padding:2px 6px;border-radius:4px}</style></head><body><p>${body}</p></body></html>`;
  };

  const exportPdf = async () => {
    setPdfError(null);
    setExporting(true);
    try {
    const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
    const doc = await PDFDocument.create();
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const regular = await doc.embedFont(StandardFonts.Helvetica);

    let page = doc.addPage([595.28, 841.89]);
    let y = 790;
    const ensureSpace = (needed: number) => {
      if (y - needed < 56) {
        page = doc.addPage([595.28, 841.89]);
        y = 790;
      }
    };

    for (const rawLine of md.split('\n')) {
      const line = rawLine.trim();
      if (!line) { y -= 12; continue; }
      const isH1 = line.startsWith('# ');
      const isH2 = line.startsWith('## ');
      const isBullet = line.startsWith('- ');
      const clean = line.replace(/^#{1,3}\s+/, '').replace(/^>\s+/, '').replace(/\*\*/g, '');
      const size = isH1 ? 20 : isH2 ? 14 : 11;
      const font = isH1 || isH2 ? bold : regular;
      const x = isBullet ? 60 : 48;
      for (const wrapped of wrapText(clean, 595.28 - x - 48, text => font.widthOfTextAtSize(text, size))) {
        ensureSpace(size + 14);
        page.drawText(wrapped, { x, y, size, font, color: rgb(0.08, 0.1, 0.16) });
        y -= size + 6;
      }
      y -= 4;
    }

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'markdown-busybee.pdf');
    } catch (e) {
      setPdfError(e instanceof Error && /encode/.test(e.message) ? 'This PDF font does not support some characters. Download HTML to keep your original text, or use Latin characters for PDF export.' : 'Could not export PDF. Your text is still available; try Download HTML.');
    } finally { setExporting(false); }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono-tabular opacity-75">{wordCount} words · ~{readMins} min read</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => downloadBlob(new Blob([toHtml()], { type: 'text/html' }), 'document.html')} className="px-3.5 py-2 rounded-xl studio-control font-semibold cursor-pointer">Download HTML</button>
          <button type="button" disabled={exporting} onClick={exportPdf} className="px-4 py-2 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>Export Vector PDF</button>
        </div>
      </div>
      {pdfError && <p role="alert" className="text-sm text-red-600">{pdfError}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea aria-label="Markdown source" value={md} onChange={(e) => setMd(e.target.value)} rows={14} className="w-full p-4 rounded-2xl font-mono-tabular text-xs studio-control" />
        <div className="rounded-2xl p-5 studio-panel prose prose-sm max-w-none overflow-y-auto max-h-[380px] space-y-2 text-sm">
          {md.split('\n').map((line, i) => {
            if (line.startsWith('# ')) return <h1 key={i} className="text-xl font-bold">{line.slice(2)}</h1>;
            if (line.startsWith('## ')) return <h2 key={i} className="text-base font-bold pt-2">{line.slice(3)}</h2>;
            if (line.startsWith('- ')) return <li key={i} className="ml-4">{line.slice(2)}</li>;
            if (line.startsWith('> ')) return <blockquote key={i} className="border-l-2 pl-3 opacity-80 italic">{line.slice(2)}</blockquote>;
            return line.trim() ? <p key={i}>{line}</p> : <div key={i} className="h-2" />;
          })}
        </div>
      </div>
    </div>
  );
};

export const AudioWritingTool: React.FC<{ toolId: SuiteToolId }> = ({ toolId }) => {
  switch (toolId) {
    case 'audio-trimmer': return <AudioTrimmerTool />;
    case 'audiogram-maker': return <AudiogramMakerTool />;
    case 'thread-splitter': return <ThreadSplitterTool />;
    case 'markdown-to-pdf': return <MarkdownToPdfTool />;
    default: return <AudioTrimmerTool />;
  }
};
