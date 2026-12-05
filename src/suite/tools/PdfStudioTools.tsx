import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCw,
  Copy,
  Check,
  FileText,
  Eraser,
} from 'lucide-react';
import type { SuiteToolId } from '@/data/suite-tools';
import {
  copyText,
  downloadBlob,
  downloadZipBundle,
  formatBytes,
  loadPdfJs,
  loadPdfLib,
  parsePageRanges,
  sanitizeFilename,
} from '../suiteUtils';

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// 1. MERGE PDF
const MergePdfTool: React.FC = () => {
  const [items, setItems] = useState<Array<{ id: string; file: File; pages: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setError(null);
    const { PDFDocument } = await loadPdfLib();
    const added: Array<{ id: string; file: File; pages: number }> = [];
    for (const file of Array.from(fileList)) {
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') continue;
      try {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        added.push({ id: `${file.name}-${Date.now()}-${Math.random()}`, file, pages: doc.getPageCount() });
      } catch {
        setError(`Could not read "${file.name}". It may be encrypted or corrupted.`);
      }
    }
    setItems((prev) => [...prev, ...added]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target]!, next[idx]!];
      return next;
    });
  };

  const handleMerge = async () => {
    if (items.length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const { PDFDocument } = await loadPdfLib();
      const merged = await PDFDocument.create();
      for (const item of items) {
        const bytes = await item.file.arrayBuffer();
        const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), 'merged-busybee.pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to merge PDFs.');
    } finally {
      setBusy(false);
    }
  };

  const totalPages = items.reduce((a, b) => a + b.pages, 0);

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">Drop 2 or more PDF files here (or click to add)</div>
        <div className="text-xs mt-1 opacity-75">Vector page copy — text stays 100% selectable and sharp</div>
      </label>

      {error && <div className="rounded-xl p-3 text-xs bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>}

      {items.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono-tabular opacity-80">
            <span>{items.length} files · {totalPages} total pages</span>
            <button type="button" onClick={() => setItems([])} className="underline cursor-pointer">Clear all</button>
          </div>
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl p-3 studio-panel">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 shrink-0 text-red-500" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{item.file.name}</div>
                  <div className="text-[11px] opacity-70 font-mono-tabular">{item.pages} pages · {formatBytes(item.file.size)}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} aria-label="Move up" className="p-1.5 rounded-lg studio-control disabled:opacity-40 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => move(idx, 1)} disabled={idx === items.length - 1} aria-label="Move down" className="p-1.5 rounded-lg studio-control disabled:opacity-40 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== item.id))} aria-label="Remove" className="p-1.5 rounded-lg studio-control text-red-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
          <button
            type="button"
            disabled={items.length < 2 || busy}
            onClick={handleMerge}
            className="w-full py-3 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
          >
            <Download className="w-4 h-4" />
            <span>{busy ? 'Merging PDFs locally...' : `Merge ${items.length} PDFs (${totalPages} pages)`}</span>
          </button>
        </div>
      )}
    </div>
  );
};

// 2. SPLIT PDF
const SplitPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<'range' | 'burst'>('range');
  const [rangeText, setRangeText] = useState('1-2');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    try {
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      setFile(f);
      setPageCount(doc.getPageCount());
      setRangeText(doc.getPageCount() > 1 ? `1-${Math.min(2, doc.getPageCount())}` : '1');
    } catch {
      setError('Could not load PDF file.');
    }
  };

  const handleSplit = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { PDFDocument } = await loadPdfLib();
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const baseName = sanitizeFilename(file.name.replace(/\.pdf$/i, ''));

      if (mode === 'range') {
        const indices = parsePageRanges(rangeText, src.getPageCount());
        if (indices.length === 0) {
          setError('No valid page numbers found in that range.');
          return;
        }
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, indices);
        pages.forEach((p) => out.addPage(p));
        const bytes = await out.save({ useObjectStreams: true });
        downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${baseName}-split.pdf`);
      } else {
        const entries: Array<{ name: string; input: Uint8Array }> = [];
        for (let i = 0; i < src.getPageCount(); i++) {
          const single = await PDFDocument.create();
          const [p] = await single.copyPages(src, [i]);
          if (p) single.addPage(p);
          const bytes = await single.save({ useObjectStreams: true });
          entries.push({ name: `${baseName}-page-${String(i + 1).padStart(3, '0')}.pdf`, input: new Uint8Array(bytes) });
        }
        await downloadZipBundle(entries, `${baseName}-pages.zip`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Split failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => loadFile(e.target.files?.[0])} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? `${file.name} (${pageCount} pages)` : 'Drop a PDF file to split'}</div>
      </label>

      {error && <div className="rounded-xl p-3 text-xs bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>}

      {file && (
        <div className="space-y-4 rounded-2xl p-4 studio-panel">
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode('range')} className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer" style={mode === 'range' ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>Extract Page Range</button>
            <button type="button" onClick={() => setMode('burst')} className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer" style={mode === 'burst' ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>Burst Every Page (ZIP)</button>
          </div>
          {mode === 'range' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium block">Page ranges (1 to {pageCount})</label>
              <input
                type="text"
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                placeholder="e.g. 1-3, 5, 8-10"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-tabular studio-control"
              />
            </div>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleSplit}
            className="w-full py-3 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
          >
            <Download className="w-4 h-4" />
            <span>{busy ? 'Splitting locally...' : mode === 'range' ? 'Extract Selected Pages (PDF)' : `Burst All ${pageCount} Pages (ZIP)`}</span>
          </button>
        </div>
      )}
    </div>
  );
};

// 3. COMPRESS PDF
const CompressPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<'lossless' | 'balanced' | 'compact'>('balanced');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; pages: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCompress = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const { PDFDocument } = await loadPdfLib();
      const rawBytes = await file.arrayBuffer();

      if (preset === 'lossless') {
        const src = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
        src.setTitle('');
        src.setAuthor('');
        src.setCreator('');
        src.setProducer('');
        const out = await src.save({ useObjectStreams: true, addDefaultPage: false });
        setResult({ blob: new Blob([new Uint8Array(out)], { type: 'application/pdf' }), pages: src.getPageCount() });
      } else {
        const pdfjs = await loadPdfJs();
        const pdf = await pdfjs.getDocument({ data: rawBytes.slice(0) }).promise;
        const outDoc = await PDFDocument.create();
        const scale = preset === 'balanced' ? 1.5 : 1.05;
        const quality = preset === 'balanced' ? 0.72 : 0.52;

        for (let p = 1; p <= pdf.numPages; p++) {
          const page = await pdf.getPage(p);
          const vp = page.getViewport({ scale });
          const origVp = page.getViewport({ scale: 1 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vp.width));
          canvas.height = Math.max(1, Math.round(vp.height));
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          const jpgBlob = await new Promise<Blob>((res, rej) =>
            canvas.toBlob((b) => (b ? res(b) : rej(new Error('JPEG encode failed'))), 'image/jpeg', quality)
          );
          const jpgImg = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
          const newPage = outDoc.addPage([origVp.width, origVp.height]);
          newPage.drawImage(jpgImg, { x: 0, y: 0, width: origVp.width, height: origVp.height });
        }
        const outBytes = await outDoc.save({ useObjectStreams: true });
        setResult({ blob: new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }), pages: pdf.numPages });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Compression failed.');
    } finally {
      setBusy(false);
    }
  };

  const savedPct = file && result ? Math.round((1 - result.blob.size / Math.max(1, file.size)) * 100) : 0;

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? `${file.name} (${formatBytes(file.size)})` : 'Drop an oversized PDF to compress'}</div>
      </label>

      {error && <div className="rounded-xl p-3 text-xs bg-red-500/10 text-red-600 dark:text-red-400">{error}</div>}

      {file && (
        <div className="space-y-4 rounded-2xl p-4 studio-panel">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ['lossless', 'Lossless Cleanup', 'Keeps text selectable'],
                ['balanced', 'Balanced (144 DPI)', 'Best for scanned PDFs'],
                ['compact', 'Compact (100 DPI)', 'Max MB reduction'],
              ] as const
            ).map(([id, label, sub]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPreset(id)}
                className="p-3 rounded-xl text-left cursor-pointer border transition"
                style={
                  preset === id
                    ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)', borderColor: 'transparent' }
                    : { backgroundColor: 'var(--bg-control)', borderColor: 'var(--border-subtle)' }
                }
              >
                <div className="text-xs font-semibold">{label}</div>
                <div className="text-[11px] opacity-75">{sub}</div>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleCompress}
            className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
          >
            {busy ? 'Compressing PDF locally...' : 'Compress PDF'}
          </button>

          {result && (
            <div className="rounded-xl p-4 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs space-y-0.5">
                <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {formatBytes(file.size)} → {formatBytes(result.blob.size)} ({savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`})
                </div>
                <div className="opacity-75">{result.pages} pages processed locally</div>
              </div>
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, `${sanitizeFilename(file.name.replace(/\.pdf$/i, ''))}-compressed.pdf`)}
                className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// 4. PDF TO IMAGE
const PdfToImageTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [scale, setScale] = useState<number>(2);
  const [pages, setPages] = useState<Array<{ num: number; url: string; blob: Blob }>>([]);
  const [busy, setBusy] = useState(false);

  const renderPages = async () => {
    if (!file) return;
    setBusy(true);
    pages.forEach((p) => URL.revokeObjectURL(p.url));
    setPages([]);
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const out: Array<{ num: number; url: string; blob: Blob }> = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext('2d')!;
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        const blob = await new Promise<Blob>((res, rej) =>
          canvas.toBlob((b) => (b ? res(b) : rej(new Error('Encode failed'))), format, 0.92)
        );
        out.push({ num: i, url: URL.createObjectURL(blob), blob });
      }
      setPages(out);
    } finally {
      setBusy(false);
    }
  };

  const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp';

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPages([]); }} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? `${file.name} (${formatBytes(file.size)})` : 'Drop a PDF to render pages as images'}</div>
      </label>

      {file && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl p-4 studio-panel">
          <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="px-3 py-2 rounded-xl text-xs font-semibold studio-control">
            <option value="image/png">PNG (Lossless)</option>
            <option value="image/jpeg">JPEG (Compact)</option>
            <option value="image/webp">WebP (Modern)</option>
          </select>
          <select value={scale} onChange={(e) => setScale(Number(e.target.value))} className="px-3 py-2 rounded-xl text-xs font-semibold studio-control">
            <option value={1}>1× (72 DPI)</option>
            <option value={2}>2× Retina (144 DPI)</option>
            <option value={3}>3× Print (216 DPI)</option>
          </select>
          <button type="button" disabled={busy} onClick={renderPages} className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            {busy ? 'Rendering pages...' : 'Render Pages'}
          </button>
          {pages.length > 0 && (
            <button
              type="button"
              onClick={() =>
                downloadZipBundle(
                  pages.map((p) => ({ name: `page-${String(p.num).padStart(3, '0')}.${ext}`, input: p.blob })),
                  `${sanitizeFilename(file.name.replace(/\.pdf$/i, ''))}-images.zip`
                )
              }
              className="ml-auto px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 bg-emerald-600 text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download All ({pages.length} ZIP)
            </button>
          )}
        </div>
      )}

      {pages.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {pages.map((p) => (
            <div key={p.num} className="rounded-xl p-2 studio-panel space-y-2">
              <img src={p.url} alt={`Page ${p.num}`} className="w-full rounded-lg border border-black/10" />
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono-tabular">Page {p.num}</span>
                <button type="button" onClick={() => downloadBlob(p.blob, `page-${p.num}.${ext}`)} className="font-semibold underline cursor-pointer">Save</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 5. IMAGES TO PDF
const ImagesToPdfTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    if (!files.length) return;
    setBusy(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.create();
      for (const f of files) {
        const imgEl = await new Promise<HTMLImageElement>((res, rej) => {
          const u = URL.createObjectURL(f);
          const im = new Image();
          im.onload = () => { URL.revokeObjectURL(u); res(im); };
          im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Decode error')); };
          im.src = u;
        });
        const c = document.createElement('canvas');
        c.width = imgEl.naturalWidth;
        c.height = imgEl.naturalHeight;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(imgEl, 0, 0);
        const jpgBlob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), 'image/jpeg', 0.92));
        const embedded = await doc.embedJpg(await jpgBlob.arrayBuffer());

        if (pageSize === 'fit') {
          const page = doc.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
        } else {
          const dims: [number, number] = pageSize === 'a4' ? [595.28, 841.89] : [612, 792];
          const page = doc.addPage(dims);
          const maxW = dims[0] - margin * 2;
          const maxH = dims[1] - margin * 2;
          const ratio = Math.min(maxW / embedded.width, maxH / embedded.height);
          const w = embedded.width * ratio;
          const h = embedded.height * ratio;
          page.drawImage(embedded, { x: (dims[0] - w) / 2, y: (dims[1] - h) / 2, width: w, height: h });
        }
      }
      const out = await doc.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), 'images-busybee.pdf');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setFiles((p) => [...p, ...Array.from(e.target.files ?? [])])} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">Drop JPG, PNG, or WebP images ({files.length} selected)</div>
      </label>

      {files.length > 0 && (
        <div className="space-y-3 rounded-2xl p-4 studio-panel">
          <div className="flex flex-wrap gap-3 items-center">
            <select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="px-3 py-2 rounded-xl text-xs font-semibold studio-control">
              <option value="a4">A4 Paper</option>
              <option value="letter">US Letter</option>
              <option value="fit">Auto-Fit (Exact Image Size)</option>
            </select>
            {pageSize !== 'fit' && (
              <label className="text-xs flex items-center gap-2">
                <span>Margin: {margin}pt</span>
                <input type="range" min={0} max={64} value={margin} onChange={(e) => setMargin(Number(e.target.value))} />
              </label>
            )}
            <button type="button" onClick={() => setFiles([])} className="ml-auto text-xs underline cursor-pointer">Clear</button>
          </div>
          <div className="text-xs opacity-75">{files.map((f) => f.name).join(', ')}</div>
          <button type="button" disabled={busy} onClick={handleExport} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            {busy ? 'Building PDF...' : `Create PDF (${files.length} images)`}
          </button>
        </div>
      )}
    </div>
  );
};

// 6. REORDER, ROTATE & DELETE PDF PAGES
const ReorderRotatePdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<Array<{ origIndex: number; thumb: string; rotate: number; deleted: boolean }>>([]);
  const [busy, setBusy] = useState(false);

  const loadPdf = async (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    setBusy(true);
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise;
      const list: typeof pages = [];
      for (let i = 1; i <= Math.min(pdf.numPages, 60); i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 0.45 });
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(vp.width));
        c.height = Math.max(1, Math.round(vp.height));
        await page.render({ canvasContext: c.getContext('2d')!, viewport: vp, canvas: c }).promise;
        list.push({ origIndex: i - 1, thumb: c.toDataURL('image/jpeg', 0.75), rotate: 0, deleted: false });
      }
      setPages(list);
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!file) return;
    const active = pages.filter((p) => !p.deleted);
    if (!active.length) return;
    setBusy(true);
    try {
      const { PDFDocument, degrees } = await loadPdfLib();
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      for (const p of active) {
        const [copied] = await out.copyPages(src, [p.origIndex]);
        if (copied) {
          const cur = copied.getRotation().angle;
          copied.setRotation(degrees((cur + p.rotate) % 360));
          out.addPage(copied);
        }
      }
      const bytes = await out.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${sanitizeFilename(file.name.replace(/\.pdf$/i, ''))}-organized.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => loadPdf(e.target.files?.[0])} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? `${file.name} (${pages.length} pages)` : 'Drop a PDF to rotate, reorder, or delete pages'}</div>
      </label>

      {pages.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {pages.map((p, idx) => (
              <div key={`${p.origIndex}-${idx}`} className={`rounded-xl p-2.5 studio-panel space-y-2 ${p.deleted ? 'opacity-40' : ''}`}>
                <div className="aspect-[3/4] flex items-center justify-center overflow-hidden rounded-lg bg-black/5">
                  <img src={p.thumb} alt={`Page ${p.origIndex + 1}`} style={{ transform: `rotate(${p.rotate}deg)` }} className="max-h-full max-w-full transition-transform" />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono-tabular">P{p.origIndex + 1}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setPages((prev) => prev.map((x, i) => (i === idx ? { ...x, rotate: (x.rotate + 90) % 360 } : x)))} aria-label="Rotate 90" className="p-1 rounded studio-control cursor-pointer"><RotateCw className="w-3 h-3" /></button>
                    <button type="button" onClick={() => setPages((prev) => prev.map((x, i) => (i === idx ? { ...x, deleted: !x.deleted } : x)))} aria-label="Toggle delete" className="p-1 rounded studio-control text-red-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button type="button" disabled={busy} onClick={handleSave} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            {busy ? 'Exporting PDF...' : `Export Organized PDF (${pages.filter((p) => !p.deleted).length} pages)`}
          </button>
        </>
      )}
    </div>
  );
};

// 7. WATERMARK PDF
const WatermarkPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [size, setSize] = useState(48);
  const [opacity, setOpacity] = useState(0.2);
  const [angle, setAngle] = useState(35);
  const [color, setColor] = useState('#DC2626');
  const [busy, setBusy] = useState(false);

  const handleApply = async () => {
    if (!file || !text.trim()) return;
    setBusy(true);
    try {
      const { PDFDocument, StandardFonts, rgb, degrees } = await loadPdfLib();
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const [r, g, b] = hexToRgb01(color);

      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text, size);
        page.drawText(text, {
          x: Math.max(20, (width - textWidth * Math.cos((angle * Math.PI) / 180)) / 2),
          y: height / 2,
          size,
          font,
          color: rgb(r, g, b),
          opacity,
          rotate: degrees(angle),
        });
      }
      const bytes = await doc.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${sanitizeFilename(file.name.replace(/\.pdf$/i, ''))}-watermarked.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? file.name : 'Drop a PDF to add a vector text watermark'}</div>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl p-4 studio-panel">
        <label className="text-xs space-y-1">
          <span className="font-medium">Watermark Text</span>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control text-sm" />
        </label>
        <label className="text-xs space-y-1">
          <span className="font-medium">Color</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-10 rounded-xl studio-control cursor-pointer" />
        </label>
        <label className="text-xs space-y-1">
          <span className="font-medium">Font Size: {size}pt</span>
          <input type="range" min={16} max={96} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full" />
        </label>
        <label className="text-xs space-y-1">
          <span className="font-medium">Opacity: {Math.round(opacity * 100)}%</span>
          <input type="range" min={0.05} max={0.8} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" />
        </label>
        <label className="text-xs space-y-1 sm:col-span-2">
          <span className="font-medium">Rotation Angle: {angle}°</span>
          <input type="range" min={-60} max={60} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" />
        </label>
        <button type="button" disabled={!file || busy} onClick={handleApply} className="sm:col-span-2 py-3 rounded-2xl text-sm font-semibold disabled:opacity-50 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          {busy ? 'Stamping PDF...' : 'Apply Watermark & Download PDF'}
        </button>
      </div>
    </div>
  );
};

// 8. SIGN PDF
const SignPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [pagePreview, setPagePreview] = useState<string | null>(null);
  const [sigPos, setSigPos] = useState({ xPct: 0.65, yPct: 0.82 });
  const [sigScale, setSigScale] = useState(0.24);
  const [includeDate, setIncludeDate] = useState(true);
  const [typedName, setTypedName] = useState('');
  const [inkColor, setInkColor] = useState('#0F172A');
  const [busy, setBusy] = useState(false);

  const padRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!file) return;
    let active = true;
    (async () => {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      if (!active) return;
      setPageCount(pdf.numPages);
      const page = await pdf.getPage(Math.min(pageNum, pdf.numPages));
      const vp = page.getViewport({ scale: 1.1 });
      const c = document.createElement('canvas');
      c.width = vp.width;
      c.height = vp.height;
      await page.render({ canvasContext: c.getContext('2d')!, viewport: vp, canvas: c }).promise;
      if (active) setPagePreview(c.toDataURL('image/png'));
    })();
    return () => { active = false; };
  }, [file, pageNum]);

  const clearPad = () => {
    const c = padRef.current;
    if (!c) return;
    c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };

  const renderTypedSignature = (name: string) => {
    setTypedName(name);
    const c = padRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!name.trim()) return;
    ctx.fillStyle = inkColor;
    ctx.font = 'italic 42px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 20, c.height / 2);
  };

  const handleExport = async () => {
    if (!file || !padRef.current) return;
    setBusy(true);
    try {
      const sigBlob = await new Promise<Blob>((res, rej) => padRef.current!.toBlob((b) => (b ? res(b) : rej()), 'image/png'));
      const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const page = doc.getPage(Math.max(0, Math.min(pageNum - 1, doc.getPageCount() - 1)));
      const { width, height } = page.getSize();
      const png = await doc.embedPng(await sigBlob.arrayBuffer());
      const drawW = width * sigScale;
      const drawH = (png.height / png.width) * drawW;
      const x = Math.max(8, Math.min(width - drawW - 8, sigPos.xPct * width - drawW / 2));
      const y = Math.max(16, Math.min(height - drawH - 8, (1 - sigPos.yPct) * height - drawH / 2));
      page.drawImage(png, { x, y, width: drawW, height: drawH });
      if (includeDate) {
        const font = await doc.embedFont(StandardFonts.Helvetica);
        page.drawText(`Signed ${new Date().toISOString().slice(0, 10)}`, { x, y: Math.max(6, y - 12), size: 9, font, color: rgb(0.3, 0.3, 0.35) });
      }
      const out = await doc.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${sanitizeFilename(file.name.replace(/\.pdf$/i, ''))}-signed.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPageNum(1); }} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? `${file.name} (${pageCount} pages)` : 'Drop a PDF to sign locally'}</div>
      </label>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl p-4 studio-panel space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">1. Draw or type signature</span>
            <button type="button" onClick={() => { clearPad(); setTypedName(''); }} className="text-xs inline-flex items-center gap-1 underline cursor-pointer"><Eraser className="w-3 h-3" />Clear</button>
          </div>
          <canvas
            ref={padRef}
            width={420}
            height={140}
            onPointerDown={(e) => {
              drawingRef.current = true;
              const rect = e.currentTarget.getBoundingClientRect();
              const ctx = e.currentTarget.getContext('2d')!;
              ctx.strokeStyle = inkColor;
              ctx.lineWidth = 3;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(((e.clientX - rect.left) / rect.width) * 420, ((e.clientY - rect.top) / rect.height) * 140);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ctx = e.currentTarget.getContext('2d')!;
              ctx.lineTo(((e.clientX - rect.left) / rect.width) * 420, ((e.clientY - rect.top) / rect.height) * 140);
              ctx.stroke();
            }}
            onPointerUp={() => { drawingRef.current = false; }}
            onPointerLeave={() => { drawingRef.current = false; }}
            className="w-full h-32 rounded-xl bg-white border border-black/15 touch-none cursor-crosshair"
          />
          <div className="flex gap-2">
            <input type="text" value={typedName} onChange={(e) => renderTypedSignature(e.target.value)} placeholder="Or type your name..." className="flex-1 px-3 py-2 rounded-xl text-xs studio-control" />
            <input type="color" value={inkColor} onChange={(e) => setInkColor(e.target.value)} aria-label="Ink color" className="w-10 h-9 rounded-xl studio-control cursor-pointer" />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <span>Size</span>
              <input type="range" min={0.12} max={0.45} step={0.02} value={sigScale} onChange={(e) => setSigScale(Number(e.target.value))} />
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={includeDate} onChange={(e) => setIncludeDate(e.target.checked)} />
              <span>Include date stamp</span>
            </label>
          </div>
          {pageCount > 1 && (
            <label className="text-xs flex items-center gap-2">
              <span>Target page:</span>
              <input type="number" min={1} max={pageCount} value={pageNum} onChange={(e) => setPageNum(Math.max(1, Math.min(pageCount, Number(e.target.value))))} className="w-16 px-2 py-1 rounded-lg studio-control font-mono-tabular" />
              <span className="opacity-70">of {pageCount}</span>
            </label>
          )}
          <button type="button" disabled={!file || busy} onClick={handleExport} className="w-full py-3 rounded-2xl text-sm font-semibold disabled:opacity-50 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            {busy ? 'Signing PDF...' : 'Download Signed PDF'}
          </button>
        </div>

        <div className="rounded-2xl p-4 studio-panel space-y-2">
          <div className="text-xs font-semibold">2. Click anywhere on the page to place signature</div>
          {pagePreview ? (
            <div
              className="relative inline-block w-full cursor-crosshair"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setSigPos({
                  xPct: (e.clientX - rect.left) / rect.width,
                  yPct: (e.clientY - rect.top) / rect.height,
                });
              }}
            >
              <img src={pagePreview} alt="PDF Page Preview" className="w-full rounded-xl border border-black/10" />
              <div
                className="absolute border-2 border-blue-500 bg-blue-500/15 rounded px-2 py-1 text-[10px] font-semibold text-blue-700 pointer-events-none"
                style={{
                  left: `${sigPos.xPct * 100}%`,
                  top: `${sigPos.yPct * 100}%`,
                  width: `${sigScale * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                Signature here
              </div>
            </div>
          ) : (
            <div className="h-56 rounded-xl flex items-center justify-center text-xs opacity-60 studio-control">Upload a PDF to preview placement</div>
          )}
        </div>
      </div>
    </div>
  );
};

// 9. EXTRACT PDF TEXT
const ExtractPdfTextTool: React.FC = () => {
  const [text, setText] = useState('');
  const [meta, setMeta] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const handleFile = async (f: File | undefined) => {
    if (!f) return;
    const pdfjs = await loadPdfJs();
    const pdf = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise;
    const chunks: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      const str = tc.items.map((it) => ('str' in it ? it.str : '')).join(' ').replace(/\s+/g, ' ').trim();
      chunks.push(`--- Page ${i} ---\n${str}`);
    }
    const full = chunks.join('\n\n');
    setText(full);
    const words = full.trim().split(/\s+/).filter(Boolean).length;
    setMeta(`${pdf.numPages} pages · ${words.toLocaleString()} words · ${full.length.toLocaleString()} chars`);
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">Drop a PDF to extract all embedded text locally</div>
      </label>

      {text && (
        <div className="space-y-2.5 rounded-2xl p-4 studio-panel">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono-tabular opacity-80">{meta}</span>
            <div className="flex gap-2">
              <button type="button" onClick={async () => { await copyText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="px-3 py-1.5 rounded-xl studio-control inline-flex items-center gap-1 font-semibold cursor-pointer">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              <button type="button" onClick={() => downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'extracted-text.txt')} className="px-3 py-1.5 rounded-xl inline-flex items-center gap-1 font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
                <Download className="w-3.5 h-3.5" />
                Download .TXT
              </button>
            </div>
          </div>
          <textarea value={text} readOnly rows={12} className="w-full p-3 rounded-xl font-mono-tabular text-xs studio-control" />
        </div>
      )}
    </div>
  );
};

// 10. STRIP PDF METADATA
const StripPdfMetadataTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<Record<string, string>>({});
  const [cleaned, setCleaned] = useState(false);

  const inspect = async (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    setCleaned(false);
    const { PDFDocument } = await loadPdfLib();
    const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    setInfo({
      Title: doc.getTitle() || '(empty)',
      Author: doc.getAuthor() || '(empty)',
      Subject: doc.getSubject() || '(empty)',
      Keywords: doc.getKeywords() || '(empty)',
      Creator: doc.getCreator() || '(empty)',
      Producer: doc.getProducer() || '(empty)',
      Created: doc.getCreationDate()?.toISOString() || '(empty)',
      Modified: doc.getModificationDate()?.toISOString() || '(empty)',
    });
  };

  const handleStrip = async () => {
    if (!file) return;
    const { PDFDocument } = await loadPdfLib();
    const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
    doc.setTitle('');
    doc.setAuthor('');
    doc.setSubject('');
    doc.setKeywords([]);
    doc.setCreator('');
    doc.setProducer('');
    const bytes = await doc.save({ useObjectStreams: true });
    setCleaned(true);
    setInfo({
      Title: '(cleared)',
      Author: '(cleared)',
      Subject: '(cleared)',
      Keywords: '(cleared)',
      Creator: '(cleared)',
      Producer: '(cleared)',
      Created: '(cleared)',
      Modified: '(cleared)',
    });
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${sanitizeFilename(file.name.replace(/\.pdf$/i, ''))}-clean.pdf`);
  };

  return (
    <div className="space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => inspect(e.target.files?.[0])} />
        <Upload className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--accent-primary)' }} />
        <div className="text-sm font-semibold">{file ? file.name : 'Drop a PDF to inspect & strip hidden metadata'}</div>
      </label>

      {file && (
        <div className="space-y-3 rounded-2xl p-4 studio-panel">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {Object.entries(info).map(([k, v]) => (
              <div key={k} className="rounded-xl p-2.5 studio-control flex justify-between gap-2">
                <span className="font-semibold opacity-75">{k}</span>
                <span className="font-mono-tabular truncate">{v}</span>
              </div>
            ))}
          </div>
          <button type="button" onClick={handleStrip} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            {cleaned ? 'Metadata Stripped & Downloaded!' : 'Strip All Metadata & Download Clean PDF'}
          </button>
        </div>
      )}
    </div>
  );
};

export const PdfStudioTool: React.FC<{ toolId: SuiteToolId }> = ({ toolId }) => {
  switch (toolId) {
    case 'merge-pdf': return <MergePdfTool />;
    case 'split-pdf': return <SplitPdfTool />;
    case 'compress-pdf': return <CompressPdfTool />;
    case 'pdf-to-image': return <PdfToImageTool />;
    case 'images-to-pdf': return <ImagesToPdfTool />;
    case 'reorder-rotate-pdf': return <ReorderRotatePdfTool />;
    case 'watermark-pdf': return <WatermarkPdfTool />;
    case 'sign-pdf': return <SignPdfTool />;
    case 'extract-pdf-text': return <ExtractPdfTextTool />;
    case 'strip-pdf-metadata': return <StripPdfMetadataTool />;
    default: return <MergePdfTool />;
  }
};
