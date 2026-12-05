import React, { useEffect, useRef, useState } from 'react';
import { Upload, Copy, Check, Undo2, Trash2 } from 'lucide-react';
import type { SuiteToolId } from '@/data/suite-tools';
import {
  canvasToBlob,
  copyText,
  downloadBlob,
  downloadZipBundle,
  fileToImage,
  formatBytes,
  sanitizeFilename,
} from '../suiteUtils';

// 11. BULK IMAGE COMPRESSOR
const CompressImageTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg'>('image/webp');
  useEffect(()=>{const canvas=document.createElement('canvas');if(!canvas.toDataURL('image/webp').startsWith('data:image/webp'))setFormat('image/jpeg');},[]);
  const [mode, setMode] = useState<'quality' | 'target-kb'>('quality');
  const [quality, setQuality] = useState(0.8);
  const [targetKb, setTargetKb] = useState(200);
  const [maxWidth, setMaxWidth] = useState(0);
  const [results, setResults] = useState<Array<{ name: string; origSize: number; blob: Blob; width:number; height:number }>>([]);
  const [busy, setBusy] = useState(false);

  const runCompress = async () => {
    if (!files.length) return;
    setBusy(true);
    const out: Array<{ name: string; origSize: number; blob: Blob; width:number; height:number }> = [];
    const ext = format === 'image/webp' ? 'webp' : 'jpg';
    try {
      for (const f of files) {
        const img = await fileToImage(f);
        const scale = maxWidth > 0 && img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = c.getContext('2d')!;
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(img, 0, 0, c.width, c.height);

        let blob: Blob;
        if (mode === 'quality') {
          blob = await canvasToBlob(c, format, quality);
        } else {
          if (!Number.isFinite(targetKb) || targetKb<15 || targetKb>5000) throw new Error('Choose a target between 15 and 5,000 KB. Your images have not been changed.');
          const targetBytes = targetKb * 1024;
          let lo = 0.08;
          let hi = 0.96;
          blob = await canvasToBlob(c, format, hi);
          if (blob.size > targetBytes) {
            let best = await canvasToBlob(c, format, lo);
            for (let step = 0; step < 7; step++) {
              const mid = (lo + hi) / 2;
              const candidate = await canvasToBlob(c, format, mid);
              if (candidate.size <= targetBytes) {
                best = candidate;
                lo = mid;
              } else {
                hi = mid;
              }
            }
            blob = best;
          }
          for(let attempt=0;blob.size>targetBytes && attempt<8;attempt++) {
            const factor=Math.min(0.85,Math.sqrt(targetBytes/blob.size)*0.9);
            c.width=Math.max(1,Math.floor(c.width*factor));c.height=Math.max(1,Math.floor(c.height*factor));
            if(format==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);}
            ctx.drawImage(img,0,0,c.width,c.height);
            blob=await canvasToBlob(c,format,0.8);
          }
          if(blob.size>targetBytes)throw new Error('Could not reach this size limit. Try a larger target or resize the image first.');
        }
        const base = sanitizeFilename(f.name.replace(/\.[^.]+$/, ''));
        out.push({ name: `${base}-compressed.${ext}`, origSize: f.size, blob, width:c.width, height:c.height });
      }
      setResults(out);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { setFiles(Array.from(e.target.files ?? [])); setResults([]); }} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{files.length ? `${files.length} image(s) ready` : 'Drop 1 to 50 PNG, JPG, or WebP images'}</div>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl p-4 studio-panel text-xs">
        <label className="space-y-1">
          <span className="font-semibold">Format</span>
          <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="w-full px-3 py-2 rounded-xl studio-control">
            <option value="image/webp">WebP (Smallest)</option>
            <option value="image/jpeg">JPEG (Universal)</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="font-semibold">Mode</span>
          <select aria-label="Compression mode" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className="w-full px-3 py-2 rounded-xl studio-control">
            <option value="quality">Quality Slider</option>
            <option value="target-kb">Exact Target KB</option>
          </select>
        </label>
        {mode === 'quality' ? (
          <label className="space-y-1">
            <span className="font-semibold">Quality: {Math.round(quality * 100)}%</span>
            <input type="range" min={0.15} max={0.98} step={0.03} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full mt-2" />
          </label>
        ) : (
          <label className="space-y-1">
            <span className="font-semibold">Max Size (KB)</span>
            <input type="number" min={15} max={5000} value={targetKb} onChange={(e) => setTargetKb(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" />
          </label>
        )}
        <label className="space-y-1">
          <span className="font-semibold">Max Width px (0 = keep)</span>
          <input type="number" min={0} max={8000} step={100} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" />
        </label>
        <button type="button" disabled={!files.length || busy} onClick={runCompress} className="sm:col-span-2 lg:col-span-4 py-3 rounded-2xl text-sm font-semibold disabled:opacity-50 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          {busy ? 'Compressing images locally...' : `Compress ${files.length || ''} Image(s)`}
        </button>
      </div>

      {results.length > 0 && (
        <div className="space-y-2 rounded-2xl p-4 studio-panel">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">{results.length} compressed</span>
            {results.length > 1 && (
              <button type="button" onClick={() => downloadZipBundle(results.map((r) => ({ name: r.name, input: r.blob })), 'compressed-images.zip')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer">
                Download All (ZIP)
              </button>
            )}
          </div>
          {results.map((r) => {
            const pct = Math.round((1 - r.blob.size / Math.max(1, r.origSize)) * 100);
            return (
              <div key={r.name} className="flex items-center justify-between gap-2 p-2.5 rounded-xl studio-control text-xs">
                <span className="truncate font-medium">{r.name} · {r.width}×{r.height}</span>
                <div className="flex items-center gap-3 shrink-0 font-mono-tabular">
                  <span>{formatBytes(r.origSize)} → <b>{formatBytes(r.blob.size)}</b> ({pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`})</span>
                  <button type="button" onClick={() => downloadBlob(r.blob, r.name)} className="underline font-semibold cursor-pointer">Save</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// 12. UNIVERSAL IMAGE CONVERTER
const ConvertImageTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [target, setTarget] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [bg, setBg] = useState('#FFFFFF');
  const [busy, setBusy] = useState(false);

  const convertAll = async () => {
    if (!files.length) return;
    setBusy(true);
    const ext = target === 'image/png' ? 'png' : target === 'image/jpeg' ? 'jpg' : 'webp';
    try {
      const converted: Array<{ name: string; input: Blob }> = [];
      for (const f of files) {
        const img = await fileToImage(f);
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 1024;
        c.height = img.naturalHeight || 1024;
        const ctx = c.getContext('2d')!;
        if (target === 'image/jpeg') {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const blob = await canvasToBlob(c, target, 0.94);
        converted.push({ name: `${sanitizeFilename(f.name.replace(/\.[^.]+$/, ''))}.${ext}`, input: blob });
      }
      if (converted.length === 1) {
        downloadBlob(converted[0]!.input, converted[0]!.name);
      } else {
        await downloadZipBundle(converted, `converted-${ext}.zip`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*,.svg" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{files.length ? `${files.length} image(s) loaded` : 'Drop PNG, JPG, WebP, GIF, or SVG images'}</div>
      </label>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl p-4 studio-panel text-xs">
        <select value={target} onChange={(e) => setTarget(e.target.value as typeof target)} className="px-3 py-2 rounded-xl font-semibold studio-control">
          <option value="image/png">Convert to PNG</option>
          <option value="image/jpeg">Convert to JPEG</option>
          <option value="image/webp">Convert to WebP</option>
        </select>
        {target === 'image/jpeg' && (
          <label className="flex items-center gap-2">
            <span>Background fill:</span>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
          </label>
        )}
        <button type="button" disabled={!files.length || busy} onClick={convertAll} className="ml-auto px-5 py-2.5 rounded-xl font-semibold disabled:opacity-50 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          {busy ? 'Converting...' : files.length > 1 ? `Convert & Download ZIP (${files.length})` : 'Convert & Download'}
        </button>
      </div>
    </div>
  );
};

// 13. RESIZE & SOCIAL CROP IMAGE
const ResizeCropImageTool: React.FC = () => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1350);
  const [fit, setFit] = useState<'cover' | 'blur' | 'pad'>('cover');
  const [padColor, setPadColor] = useState('#0F172A');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const presets = [
    ['IG Portrait 4:5', 1080, 1350],
    ['Reels / TikTok 9:16', 1080, 1920],
    ['Square 1:1', 1080, 1080],
    ['YouTube 16:9', 1280, 720],
    ['OG / LinkedIn', 1200, 630],
  ] as const;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (fit === 'cover') {
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
    } else {
      if (fit === 'blur') {
        const bgScale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
        ctx.save();
        ctx.filter = 'blur(32px) brightness(0.75)';
        ctx.drawImage(img, (width - img.naturalWidth * bgScale) / 2, (height - img.naturalHeight * bgScale) / 2, img.naturalWidth * bgScale, img.naturalHeight * bgScale);
        ctx.restore();
      } else {
        ctx.fillStyle = padColor;
        ctx.fillRect(0, 0, width, height);
      }
      const fgScale = Math.min(width / img.naturalWidth, height / img.naturalHeight);
      const fw = img.naturalWidth * fgScale;
      const fh = img.naturalHeight * fgScale;
      ctx.drawImage(img, (width - fw) / 2, (height - fh) / 2, fw, fh);
    }
  }, [img, width, height, fit, padColor]);

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImg(await fileToImage(f)); }} />
        <Upload className="w-5 h-5 mx-auto mb-1.5" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{img ? `Loaded (${img.naturalWidth}×${img.naturalHeight})` : 'Drop an image to resize or crop'}</div>
      </label>

      <div className="flex flex-wrap gap-1.5">
        {presets.map(([label, w, h]) => (
          <button key={label} type="button" onClick={() => { setWidth(w); setHeight(h); }} className="px-3 py-1.5 rounded-full text-xs font-medium studio-control cursor-pointer">
            {label} ({w}×{h})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl p-4 studio-panel text-xs">
        <label className="space-y-1"><span className="font-semibold">Width</span><input type="number" min={16} max={6000} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Height</span><input type="number" min={16} max={6000} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1">
          <span className="font-semibold">Fit Mode</span>
          <select value={fit} onChange={(e) => setFit(e.target.value as typeof fit)} className="w-full px-3 py-2 rounded-xl studio-control">
            <option value="cover">Crop to Fill</option>
            <option value="blur">Blur Fill</option>
            <option value="pad">Solid Pad</option>
          </select>
        </label>
        {fit === 'pad' && (
          <label className="space-y-1"><span className="font-semibold">Pad Color</span><input type="color" value={padColor} onChange={(e) => setPadColor(e.target.value)} className="w-full h-9 rounded-xl cursor-pointer" /></label>
        )}
      </div>

      {img && (
        <div className="space-y-3">
          <div className="rounded-2xl p-4 studio-panel flex justify-center bg-black/5">
            <canvas ref={canvasRef} className="max-h-[420px] max-w-full rounded-xl shadow" />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!canvasRef.current) return;
              downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), `resized-${width}x${height}.png`);
            }}
            className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
          >
            Download Resized PNG ({width}×{height})
          </button>
        </div>
      )}
    </div>
  );
};

// 14. SCREENSHOT STUDIO
const GRADIENTS = [
  { name: 'Cobalt Dawn', stops: ['#0F2A7A', '#2563EB', '#38BDF8'] },
  { name: 'Sunset Flame', stops: ['#F97316', '#EC4899', '#7C3AED'] },
  { name: 'Emerald Mint', stops: ['#064E3B', '#059669', '#34D399'] },
  { name: 'Obsidian Slate', stops: ['#090B10', '#1E293B', '#334155'] },
  { name: 'Editorial Cream', stops: ['#F5F0E6', '#E8DFD1', '#DFD3C3'] },
  { name: 'Violet Mesh', stops: ['#3B0764', '#7C3AED', '#EC4899'] },
];

const ScreenshotStudioTool: React.FC = () => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [gradIdx, setGradIdx] = useState(0);
  const [padding, setPadding] = useState(72);
  const [radius, setRadius] = useState(18);
  const [shadow, setShadow] = useState(42);
  const [chrome, setChrome] = useState(true);
  const [handle, setHandle] = useState('@busybee');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      const blob = item?.getAsFile();
      if (blob) setImg(await fileToImage(blob));
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const srcW = img?.naturalWidth ?? 1200;
    const srcH = img?.naturalHeight ?? 740;
    const barH = chrome ? 38 : 0;
    const outW = srcW + padding * 2;
    const outH = srcH + barH + padding * 2;
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d')!;
    const g = GRADIENTS[gradIdx]!;
    const lin = ctx.createLinearGradient(0, 0, outW, outH);
    lin.addColorStop(0, g.stops[0]!);
    lin.addColorStop(0.5, g.stops[1]!);
    lin.addColorStop(1, g.stops[2]!);
    ctx.fillStyle = lin;
    ctx.fillRect(0, 0, outW, outH);

    // Shadow & Rounded window
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = shadow;
    ctx.shadowOffsetY = Math.round(shadow * 0.45);
    ctx.beginPath();
    ctx.roundRect(padding, padding, srcW, srcH + barH, radius);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padding, padding, srcW, srcH + barH, radius);
    ctx.clip();

    if (chrome) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(padding, padding, srcW, barH);
      ['#FF5F56', '#FFBD2E', '#27C93F'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(padding + 22 + i * 20, padding + barH / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (img) {
      ctx.drawImage(img, padding, padding + barH, srcW, srcH);
    } else {
      ctx.fillStyle = '#0B1020';
      ctx.fillRect(padding, padding + barH, srcW, srcH);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '600 32px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Drop or Paste (Cmd/Ctrl+V) Any Screenshot', outW / 2, outH / 2);
    }
    ctx.restore();

    if (handle.trim()) {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 18px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(handle, outW - 24, outH - 20);
    }
  }, [img, gradIdx, padding, radius, shadow, chrome, handle]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="space-y-3 rounded-2xl p-4 studio-panel text-xs">
          <label className="block rounded-xl border border-dashed p-3 text-center cursor-pointer studio-control">
            <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImg(await fileToImage(f)); }} />
            <span className="font-semibold">Upload Screenshot (or Cmd/Ctrl+V)</span>
          </label>
          <div>
            <div className="font-semibold mb-1.5">Backdrop</div>
            <div className="grid grid-cols-3 gap-1.5">
              {GRADIENTS.map((g, i) => (
                <button key={g.name} type="button" onClick={() => setGradIdx(i)} className={`h-8 rounded-lg cursor-pointer border-2 ${gradIdx === i ? 'border-white ring-2 ring-blue-500' : 'border-transparent'}`} style={{ background: `linear-gradient(135deg, ${g.stops.join(',')})` }} title={g.name} />
              ))}
            </div>
          </div>
          <label className="block space-y-1"><span>Padding: {padding}px</span><input type="range" min={20} max={160} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full" /></label>
          <label className="block space-y-1"><span>Corner Radius: {radius}px</span><input type="range" min={0} max={36} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
          <label className="block space-y-1"><span>Shadow Depth: {shadow}px</span><input type="range" min={0} max={90} value={shadow} onChange={(e) => setShadow(Number(e.target.value))} className="w-full" /></label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={chrome} onChange={(e) => setChrome(e.target.checked)} /><span>macOS Window Bar</span></label>
          <label className="block space-y-1"><span>@Handle Stamp</span><input type="text" value={handle} onChange={(e) => setHandle(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
          <button type="button" onClick={async () => { if (canvasRef.current) downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), 'screenshot-studio.png'); }} className="w-full py-2.5 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            Download Crisp PNG
          </button>
        </div>

        <div className="lg:col-span-2 rounded-2xl p-4 studio-panel flex items-center justify-center bg-black/5">
          <canvas ref={canvasRef} className="max-h-[480px] max-w-full rounded-xl shadow-lg" />
        </div>
      </div>
    </div>
  );
};

// 15. CAROUSEL & GRID SLICER
const GridSlicerTool: React.FC = () => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(()=>()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);},[previewUrl]);
  const [cols, setCols] = useState(4);
  const [rows, setRows] = useState(1);

  const load = async (f: File | undefined) => {
    if (!f) return;
    setImg(await fileToImage(f));
    setPreviewUrl(URL.createObjectURL(f));
  };

  const handleSlice = async () => {
    if (!img) return;
    const tileW = Math.floor(img.naturalWidth / cols);
    const tileH = Math.floor(img.naturalHeight / rows);
    const entries: Array<{ name: string; input: Blob }> = [];
    let count = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const canvas = document.createElement('canvas');
        canvas.width = tileW;
        canvas.height = tileH;
        canvas.getContext('2d')!.drawImage(img, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH);
        entries.push({ name: `slice-${String(count++).padStart(2, '0')}.png`, input: await canvasToBlob(canvas, 'image/png') });
      }
    }
    await downloadZipBundle(entries, `grid-${cols}x${rows}-slices.zip`);
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" className="hidden" onChange={(e) => load(e.target.files?.[0])} />
        <Upload className="w-5 h-5 mx-auto mb-1.5" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{img ? `Loaded (${img.naturalWidth}×${img.naturalHeight})` : 'Drop a banner or photo to slice'}</div>
      </label>

      <div className="flex flex-wrap gap-2 text-xs">
        {([['4-Slide Carousel', 4, 1], ['3-Slide Carousel', 3, 1], ['2×2 X Grid', 2, 2], ['3×3 IG Grid', 3, 3]] as const).map(([label, c, r]) => (
          <button key={label} type="button" onClick={() => { setCols(c); setRows(r); }} className="px-3 py-1.5 rounded-full font-semibold cursor-pointer" style={cols === c && rows === r ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>
            {label}
          </button>
        ))}
      </div>

      {previewUrl && (
        <div className="space-y-3">
          <div className="relative inline-block w-full rounded-2xl overflow-hidden border border-black/10">
            <img src={previewUrl} alt="Grid preview" className="w-full block" />
            <div className="absolute inset-0 grid pointer-events-none" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
              {Array.from({ length: cols * rows }).map((_, i) => (
                <div key={i} className="border border-dashed border-white/90 flex items-center justify-center bg-black/10">
                  <span className="px-2 py-0.5 rounded bg-black/60 text-white text-xs font-mono-tabular">{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
          <button type="button" onClick={handleSlice} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            Slice &amp; Download {cols * rows} PNGs (ZIP)
          </button>
        </div>
      )}
    </div>
  );
};

// 16. STRIP IMAGE EXIF
const StripImageExifTool: React.FC = () => {
  const [items, setItems] = useState<Array<{ file: File; hasExif: boolean }>>([]);
  const [busy, setBusy] = useState(false);

  const inspectFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const checked: Array<{ file: File; hasExif: boolean }> = [];
    for (const file of Array.from(fileList)) {
      const buf = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
      const str = new TextDecoder('latin1').decode(buf);
      const hasExif = str.includes('Exif') || str.includes('http://ns.adobe.com/xap') || str.includes('GPS');
      checked.push({ file, hasExif });
    }
    setItems(checked);
  };

  const cleanAll = async () => {
    if (!items.length) return;
    setBusy(true);
    try {
      const cleaned: Array<{ name: string; input: Blob }> = [];
      for (const { file } of items) {
        const img = await fileToImage(file);
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext('2d')!.drawImage(img, 0, 0);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const ext = mime === 'image/png' ? 'png' : 'jpg';
        cleaned.push({ name: `${sanitizeFilename(file.name.replace(/\.[^.]+$/, ''))}-clean.${ext}`, input: await canvasToBlob(c, mime, 0.95) });
      }
      if (cleaned.length === 1) downloadBlob(cleaned[0]!.input, cleaned[0]!.name);
      else await downloadZipBundle(cleaned, 'exif-cleaned-photos.zip');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => inspectFiles(e.target.files)} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">Drop 1 or more photos to scan &amp; strip EXIF / GPS data</div>
      </label>

      {items.length > 0 && (
        <div className="space-y-2 rounded-2xl p-4 studio-panel">
          {items.map((it) => (
            <div key={it.file.name} className="flex items-center justify-between text-xs p-2.5 rounded-xl studio-control">
              <span className="truncate font-medium">{it.file.name} ({formatBytes(it.file.size)})</span>
              <span className={`px-2 py-0.5 rounded-full font-semibold ${it.hasExif ? 'bg-amber-500/15 text-amber-600' : 'bg-emerald-500/15 text-emerald-600'}`}>
                {it.hasExif ? 'EXIF / Metadata Detected' : 'Minimal Headers'}
              </span>
            </div>
          ))}
          <button type="button" disabled={busy} onClick={cleanAll} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            {busy ? 'Scrubbing pixels...' : `Strip All EXIF & Download (${items.length})`}
          </button>
        </div>
      )}
    </div>
  );
};

// 17. IMAGE WATERMARK
const ImageWatermarkTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState('@busybee');
  const [mode, setMode] = useState<'br' | 'center' | 'tile'>('br');
  const [opacity, setOpacity] = useState(0.5);
  const [color, setColor] = useState('#FFFFFF');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const drawWatermark = (c: HTMLCanvasElement, img: HTMLImageElement) => {
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    const fontSize = Math.max(18, Math.round(c.width * 0.045));
    ctx.font = `700 ${fontSize}px Inter, sans-serif`;
    if (mode === 'br') {
      ctx.textAlign = 'right';
      ctx.fillText(text, c.width - fontSize, c.height - fontSize);
    } else if (mode === 'center') {
      ctx.textAlign = 'center';
      ctx.fillText(text, c.width / 2, c.height / 2);
    } else {
      ctx.rotate(-0.45);
      for (let y = -c.height; y < c.height * 2; y += fontSize * 4) {
        for (let x = -c.width; x < c.width * 2; x += fontSize * 10) {
          ctx.fillText(text, x, y);
        }
      }
    }
    ctx.restore();
  };

  useEffect(() => {
    if (!files[0] || !canvasRef.current) return;
    fileToImage(files[0]).then((img) => { if (canvasRef.current) drawWatermark(canvasRef.current, img); });
  }, [files, text, mode, opacity, color]);

  const exportAll = async () => {
    if (!files.length) return;
    const entries: Array<{ name: string; input: Blob }> = [];
    for (const f of files) {
      const img = await fileToImage(f);
      const c = document.createElement('canvas');
      drawWatermark(c, img);
      entries.push({ name: `${sanitizeFilename(f.name.replace(/\.[^.]+$/, ''))}-wm.png`, input: await canvasToBlob(c, 'image/png') });
    }
    if (entries.length === 1) downloadBlob(entries[0]!.input, entries[0]!.name);
    else await downloadZipBundle(entries, 'watermarked-images.zip');
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        <Upload className="w-5 h-5 mx-auto mb-1.5" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{files.length ? `${files.length} image(s) ready` : 'Drop 1 or more images to watermark'}</div>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl p-4 studio-panel text-xs">
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} className="px-3 py-2 rounded-xl studio-control" placeholder="@handle or copyright" />
        <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className="px-3 py-2 rounded-xl studio-control">
          <option value="br">Bottom Right</option>
          <option value="center">Center</option>
          <option value="tile">Tiled Proof</option>
        </select>
        <label className="flex items-center gap-2"><span>Opacity</span><input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} /></label>
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-9 rounded-xl cursor-pointer" />
      </div>

      {files.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-2xl p-3 studio-panel flex justify-center bg-black/5">
            <canvas ref={canvasRef} className="max-h-[380px] max-w-full rounded-xl" />
          </div>
          <button type="button" onClick={exportAll} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            Export Watermarked {files.length > 1 ? `ZIP (${files.length})` : 'PNG'}
          </button>
        </div>
      )}
    </div>
  );
};

// 18. COLOR PALETTE EXTRACTOR
const ColorPaletteExtractorTool: React.FC = () => {
  const [colors, setColors] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  const extract = async (f: File | undefined) => {
    if (!f) return;
    const img = await fileToImage(f);
    const c = document.createElement('canvas');
    c.width = 140;
    c.height = 140;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, 140, 140);
    const data = ctx.getImageData(0, 0, 140, 140).data;
    const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

    for (let i = 0; i < data.length; i += 16) {
      const a = data[i + 3]!;
      if (a < 128) continue;
      const r = Math.round(data[i]! / 24) * 24;
      const g = Math.round(data[i + 1]! / 24) * 24;
      const b = Math.round(data[i + 2]! / 24) * 24;
      const key = `${r},${g},${b}`;
      const existing = buckets.get(key);
      if (existing) existing.count++;
      else buckets.set(key, { r: Math.min(255, r), g: Math.min(255, g), b: Math.min(255, b), count: 1 });
    }

    const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
    const picked: Array<{ r: number; g: number; b: number }> = [];
    for (const item of sorted) {
      if (picked.every((p) => Math.hypot(p.r - item.r, p.g - item.g, p.b - item.b) > 55)) {
        picked.push(item);
        if (picked.length >= 8) break;
      }
    }
    setColors(picked.map((p) => `#${[p.r, p.g, p.b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`));
  };

  const cssVars = `:root {\n${colors.map((hex, i) => `  --palette-${i + 1}: ${hex};`).join('\n')}\n}`;

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" className="hidden" onChange={(e) => extract(e.target.files?.[0])} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">Drop any image or screenshot to extract its color palette</div>
      </label>

      {colors.length > 0 && (
        <div className="space-y-4 rounded-2xl p-4 studio-panel">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {colors.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={async () => { await copyText(hex); setCopied(hex); setTimeout(() => setCopied(null), 1200); }}
                className="rounded-xl overflow-hidden border border-black/10 text-left cursor-pointer"
              >
                <div className="h-20" style={{ backgroundColor: hex }} />
                <div className="p-2 text-xs font-mono-tabular flex items-center justify-between">
                  <span>{hex}</span>
                  {copied === hex ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 opacity-60" />}
                </div>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => copyText(cssVars)} className="px-4 py-2 rounded-xl text-xs font-semibold studio-control cursor-pointer">Copy CSS Variables</button>
          </div>
        </div>
      )}
    </div>
  );
};

// 19. FAVICON GENERATOR
const FaviconGeneratorTool: React.FC = () => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [bg, setBg] = useState('#062063');
  const [useBg, setUseBg] = useState(true);
  const [paddingPct, setPaddingPct] = useState(12);
  const [radiusPct, setRadiusPct] = useState(22);

  const renderIcon = (size: number): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const r = (radiusPct / 100) * size;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, r);
    ctx.clip();
    if (useBg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
    }
    if (img) {
      const pad = (paddingPct / 100) * size;
      const avail = size - pad * 2;
      const scale = Math.min(avail / img.naturalWidth, avail / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
    }
    return c;
  };

  const downloadPack = async () => {
    if (!img) return;
    const sizes: Array<[string, number]> = [
      ['favicon-16x16.png', 16],
      ['favicon-32x32.png', 32],
      ['favicon-48x48.png', 48],
      ['apple-touch-icon.png', 180],
      ['android-chrome-192x192.png', 192],
      ['android-chrome-512x512.png', 512],
    ];
    const entries: Array<{ name: string; input: Blob | string }> = [];
    for (const [name, sz] of sizes) {
      entries.push({ name, input: await canvasToBlob(renderIcon(sz), 'image/png') });
    }
    entries.push({
      name: 'site.webmanifest',
      input: JSON.stringify({
        name: 'App',
        short_name: 'App',
        icons: [
          { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
        theme_color: bg,
        background_color: bg,
        display: 'standalone',
      }, null, 2),
    });
    await downloadZipBundle(entries, 'favicon-pack-busybee.zip');
  };

  const snippet = `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*,.svg" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImg(await fileToImage(f)); }} />
        <Upload className="w-5 h-5 mx-auto mb-1.5" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{img ? `Logo loaded (${img.naturalWidth}×${img.naturalHeight})` : 'Drop a square PNG or SVG logo'}</div>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl p-4 studio-panel text-xs">
        <label className="flex items-center gap-2"><input type="checkbox" checked={useBg} onChange={(e) => setUseBg(e.target.checked)} /><span>Background Fill</span><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-8 h-8 rounded cursor-pointer" /></label>
        <label className="space-y-1"><span>Padding: {paddingPct}%</span><input type="range" min={0} max={30} value={paddingPct} onChange={(e) => setPaddingPct(Number(e.target.value))} className="w-full" /></label>
        <label className="space-y-1"><span>Corner Radius: {radiusPct}%</span><input type="range" min={0} max={50} value={radiusPct} onChange={(e) => setRadiusPct(Number(e.target.value))} className="w-full" /></label>
        <button type="button" disabled={!img} onClick={downloadPack} className="sm:col-span-3 py-3 rounded-2xl text-sm font-semibold disabled:opacity-50 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          Download Complete Favicon &amp; PWA Pack (ZIP)
        </button>
      </div>

      <div className="rounded-2xl p-4 studio-panel space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span>HTML &lt;head&gt; Snippet</span>
          <button type="button" onClick={() => copyText(snippet)} className="underline cursor-pointer">Copy HTML</button>
        </div>
        <pre className="p-3 rounded-xl text-[11px] font-mono-tabular overflow-x-auto studio-control">{snippet}</pre>
      </div>
    </div>
  );
};

// 20. BLUR & REDACT IMAGE
const BlurRedactImageTool: React.FC = () => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [style, setStyle] = useState<'solid' | 'pixel' | 'blur'>('solid');
  const [boxes, setBoxes] = useState<Array<{ x: number; y: number; w: number; h: number; style: 'solid' | 'pixel' | 'blur' }>>([]);
  const [draft, setDraft] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);

    const drawBox = (b: { x: number; y: number; w: number; h: number; style: 'solid' | 'pixel' | 'blur' }) => {
      const rx = Math.min(b.x, b.x + b.w);
      const ry = Math.min(b.y, b.y + b.h);
      const rw = Math.abs(b.w);
      const rh = Math.abs(b.h);
      if (rw < 2 || rh < 2) return;
      if (b.style === 'solid') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(rx, ry, rw, rh);
      } else if (b.style === 'blur') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        ctx.filter = 'blur(18px)';
        ctx.drawImage(img, 0, 0);
        ctx.restore();
      } else {
        const tmp = document.createElement('canvas');
        const px = Math.max(4, Math.round(rw / 14));
        const py = Math.max(4, Math.round(rh / 14));
        tmp.width = px;
        tmp.height = py;
        tmp.getContext('2d')!.drawImage(img, rx, ry, rw, rh, 0, 0, px, py);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, 0, 0, px, py, rx, ry, rw, rh);
        ctx.imageSmoothingEnabled = true;
      }
    };

    boxes.forEach(drawBox);
    if (draft) {
      drawBox({ ...draft, style });
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 3;
      ctx.strokeRect(draft.x, draft.y, draft.w, draft.h);
    }
  }, [img, boxes, draft, style]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setImg(await fileToImage(f)); setBoxes([]); } }} />
        <Upload className="w-5 h-5 mx-auto mb-1.5" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{img ? 'Click & drag directly on image to redact regions' : 'Drop a screenshot or photo to redact'}</div>
      </label>

      {img && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {([['solid', 'Solid Black (Safest)'], ['pixel', 'Pixelate'], ['blur', 'Gaussian Blur']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setStyle(id)} className="px-3 py-1.5 rounded-full font-semibold cursor-pointer" style={style === id ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>
                {label}
              </button>
            ))}
            <button type="button" onClick={() => setBoxes((b) => b.slice(0, -1))} className="ml-auto px-3 py-1.5 rounded-full studio-control inline-flex items-center gap-1 cursor-pointer"><Undo2 className="w-3.5 h-3.5" />Undo</button>
            <button type="button" onClick={() => setBoxes([])} className="px-3 py-1.5 rounded-full studio-control inline-flex items-center gap-1 text-red-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" />Clear</button>
          </div>
          <div className="rounded-2xl p-3 studio-panel flex justify-center bg-black/5">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                const pt = toCanvasCoords(e);
                setDraft({ x: pt.x, y: pt.y, w: 0, h: 0 });
              }}
              onPointerMove={(e) => {
                if (!draft) return;
                const pt = toCanvasCoords(e);
                setDraft({ ...draft, w: pt.x - draft.x, h: pt.y - draft.y });
              }}
              onPointerUp={() => {
                if (draft && Math.abs(draft.w) > 4 && Math.abs(draft.h) > 4) {
                  setBoxes((b) => [...b, { ...draft, style }]);
                }
                setDraft(null);
              }}
              className="max-h-[460px] max-w-full rounded-xl cursor-crosshair touch-none"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!canvasRef.current) return;
              downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), 'redacted-busybee.png');
            }}
            className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
          >
            Download Permanently Redacted PNG ({boxes.length} masks)
          </button>
        </>
      )}
    </div>
  );
};

export const ImageStudioTool: React.FC<{ toolId: SuiteToolId }> = ({ toolId }) => {
  switch (toolId) {
    case 'compress-image': return <CompressImageTool />;
    case 'convert-image': return <ConvertImageTool />;
    case 'resize-crop-image': return <ResizeCropImageTool />;
    case 'screenshot-studio': return <ScreenshotStudioTool />;
    case 'grid-slicer': return <GridSlicerTool />;
    case 'strip-image-exif': return <StripImageExifTool />;
    case 'image-watermark': return <ImageWatermarkTool />;
    case 'color-palette-extractor': return <ColorPaletteExtractorTool />;
    case 'favicon-generator': return <FaviconGeneratorTool />;
    case 'blur-redact-image': return <BlurRedactImageTool />;
    default: return <CompressImageTool />;
  }
};
