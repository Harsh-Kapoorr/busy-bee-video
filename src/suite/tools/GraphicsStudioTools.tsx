import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Download, Upload, QrCode } from 'lucide-react';
import type { SuiteToolId } from '@/data/suite-tools';
import {
  canvasToBlob,
  downloadBlob,
  downloadZipBundle,
  loadPdfLib,
  sanitizeFilename,
} from '../suiteUtils';

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// 21. TIER LIST MAKER
interface TierRow {
  id: string;
  label: string;
  color: string;
  items: Array<{ id: string; text: string; imgUrl?: string }>;
}

const DEFAULT_TIERS: TierRow[] = [
  { id: 'S', label: 'S', color: '#EF4444', items: [{ id: '1', text: 'Busy Bee' }] },
  { id: 'A', label: 'A', color: '#F97316', items: [{ id: '2', text: 'Local First' }] },
  { id: 'B', label: 'B', color: '#EAB308', items: [{ id: '3', text: 'Fast Exports' }] },
  { id: 'C', label: 'C', color: '#22C55E', items: [] },
  { id: 'D', label: 'D', color: '#3B82F6', items: [] },
];

const TierListMakerTool: React.FC = () => {
  const [title, setTitle] = useState('2026 Creator Tools Tier List');
  const [tiers, setTiers] = useState<TierRow[]>(DEFAULT_TIERS);
  const tierUrls=useRef(new Set<string>());
  useEffect(()=>{const next=new Set(tiers.flatMap(t=>t.items.flatMap(i=>i.imgUrl ? [i.imgUrl] : [])));for(const url of tierUrls.current)if(!next.has(url))URL.revokeObjectURL(url);tierUrls.current=next;},[tiers]);
  useEffect(()=>()=>{for(const url of tierUrls.current)URL.revokeObjectURL(url);},[]);
  const [newItem, setNewItem] = useState('');
  const [targetTier, setTargetTier] = useState('S');

  const addItem = () => {
    const lines = newItem.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!lines.length) return;
    setTiers((prev) =>
      prev.map((t) =>
        t.id === targetTier
          ? { ...t, items: [...t.items, ...lines.map((l) => ({ id: `${Date.now()}-${Math.random()}`, text: l }))] }
          : t
      )
    );
    setNewItem('');
  };

  const addImages = (files: FileList | null) => {
    if (!files?.length) return;
    const added = Array.from(files).map((f) => ({
      id: `${Date.now()}-${Math.random()}`,
      text: f.name.replace(/\.[^.]+$/, '').slice(0, 14),
      imgUrl: URL.createObjectURL(f),
    }));
    setTiers((prev) => prev.map((t) => (t.id === targetTier ? { ...t, items: [...t.items, ...added] } : t)));
  };

  const moveItem = (fromTierId: string, itemId: string, toTierId: string) => {
    if (fromTierId === toTierId) return;
    let moved: TierRow['items'][number] | null = null;
    setTiers((prev) => {
      const removed = prev.map((t) => {
        if (t.id !== fromTierId) return t;
        const found = t.items.find((i) => i.id === itemId);
        if (found) moved = found;
        return { ...t, items: t.items.filter((i) => i.id !== itemId) };
      });
      if (!moved) return prev;
      return removed.map((t) => (t.id === toTierId ? { ...t, items: [...t.items, moved!] } : t));
    });
  };

  const exportPng = async () => {
    const width = 1600;
    const rowH = 128;
    const headerH = 92;
    const height = headerH + tiers.length * (rowH + 12) + 40;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0B0F19';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 36px Inter, sans-serif';
    ctx.fillText(title, 36, 58);

    for (let r = 0; r < tiers.length; r++) {
      const tier = tiers[r]!;
      const y = headerH + r * (rowH + 12);
      ctx.fillStyle = tier.color;
      ctx.beginPath();
      ctx.roundRect(36, y, 128, rowH, 16);
      ctx.fill();

      ctx.fillStyle = '#090B10';
      ctx.font = '800 44px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tier.label, 36 + 64, y + rowH / 2);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#151B2B';
      ctx.beginPath();
      ctx.roundRect(176, y, width - 212, rowH, 16);
      ctx.fill();

      let x = 192;
      for (const item of tier.items) {
        if (item.imgUrl) {
          const im = new Image();
          im.src = item.imgUrl;
          await new Promise<void>((res) => {
            if (im.complete) res();
            else im.onload = () => res();
          });
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x, y + 14, 100, 100, 12);
          ctx.clip();
          ctx.drawImage(im, x, y + 14, 100, 100);
          ctx.restore();
          x += 114;
        } else {
          ctx.font = '600 22px Inter, sans-serif';
          const tw = Math.min(260, Math.max(90, ctx.measureText(item.text).width + 36));
          ctx.fillStyle = '#242E47';
          ctx.beginPath();
          ctx.roundRect(x, y + 28, tw, 72, 12);
          ctx.fill();
          ctx.fillStyle = '#F8FAFC';
          ctx.fillText(item.text, x + 18, y + 64, tw - 24);
          x += tw + 14;
        }
        if (x > width - 140) break;
      }
    }
    downloadBlob(await canvasToBlob(c, 'image/png'), `${sanitizeFilename(title)}.png`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl text-sm font-semibold studio-control" />
        <button type="button" onClick={exportPng} className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          <Download className="w-3.5 h-3.5" /> Export 2× PNG
        </button>
      </div>

      <div className="rounded-2xl p-3 sm:p-4 bg-[#0B0F19] text-white space-y-2">
        {tiers.map((tier) => (
          <div key={tier.id} className="flex items-stretch gap-2 min-h-[72px]">
            <input
              type="text"
              value={tier.label}
              onChange={(e) => setTiers((prev) => prev.map((t) => (t.id === tier.id ? { ...t, label: e.target.value.slice(0, 6) } : t)))}
              aria-label={`Tier ${tier.id} label`}
              className="w-16 sm:w-20 rounded-xl font-black text-xl text-center text-slate-950 shrink-0"
              style={{ backgroundColor: tier.color }}
            />
            <div className="flex-1 rounded-xl bg-white/[0.06] p-2 flex flex-wrap gap-2 items-center">
              {tier.items.map((item) => (
                <div key={item.id} className="group flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 text-xs font-medium">
                  {item.imgUrl && <img src={item.imgUrl} alt={item.text} className="w-8 h-8 rounded object-cover" />}
                  <span>{item.text}</span>
                  <select
                    value={tier.id}
                    onChange={(e) => moveItem(tier.id, item.id, e.target.value)}
                    aria-label="Move tier"
                    className="bg-black/40 rounded px-1 py-0.5 text-[10px] cursor-pointer"
                  >
                    {tiers.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                  </select>
                  <button type="button" onClick={() => setTiers((prev) => prev.map((t) => (t.id === tier.id ? { ...t, items: t.items.filter((x) => x.id !== item.id) } : t)))} className="opacity-60 hover:opacity-100 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl p-4 studio-panel text-xs">
        <textarea value={newItem} onChange={(e) => setNewItem(e.target.value)} rows={2} placeholder="Add text items (one per line)..." className="sm:col-span-2 px-3 py-2 rounded-xl studio-control" />
        <div className="flex flex-col gap-2">
          <select value={targetTier} onChange={(e) => setTargetTier(e.target.value)} className="px-3 py-2 rounded-xl studio-control font-semibold">
            {tiers.map((t) => <option key={t.id} value={t.id}>Add to Tier {t.label}</option>)}
          </select>
          <div className="flex gap-1.5">
            <button type="button" onClick={addItem} className="flex-1 py-2 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>Add Text</button>
            <label className="px-3 py-2 rounded-xl studio-control font-semibold cursor-pointer inline-flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" /> Img
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addImages(e.target.files)} />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

// 22. 2x2 QUADRANT MAKER
const QuadrantMakerTool: React.FC = () => {
  const [title, setTitle] = useState('Feature Priority Matrix');
  const [topLabel, setTopLabel] = useState('High Impact');
  const [bottomLabel, setBottomLabel] = useState('Low Impact');
  const [leftLabel, setLeftLabel] = useState('Low Effort');
  const [rightLabel, setRightLabel] = useState('High Effort');
  const [points, setPoints] = useState([
    { id: '1', label: 'PDF Studio', x: 0.24, y: 0.2, color: '#10B981' },
    { id: '2', label: 'Screenshot Frame', x: 0.32, y: 0.35, color: '#3B82F6' },
    { id: '3', label: 'Video WebCodecs', x: 0.78, y: 0.18, color: '#F59E0B' },
    { id: '4', label: 'Legacy Flash', x: 0.8, y: 0.82, color: '#EF4444' },
  ]);
  const [newLabel, setNewLabel] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dark, setDark] = useState(true);

  const exportPng = async () => {
    const sz = 1400;
    const pad = 120;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = dark ? '#0B0F19' : '#FAF8F5';
    ctx.fillRect(0, 0, sz, sz);

    ctx.fillStyle = dark ? '#FFFFFF' : '#0F172A';
    ctx.font = '700 40px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, sz / 2, 62);

    const gridW = sz - pad * 2;
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, pad, gridW, gridW);
    ctx.beginPath();
    ctx.moveTo(sz / 2, pad);
    ctx.lineTo(sz / 2, sz - pad);
    ctx.moveTo(pad, sz / 2);
    ctx.lineTo(sz - pad, sz / 2);
    ctx.stroke();

    ctx.font = '600 24px Inter, sans-serif';
    ctx.fillStyle = dark ? '#94A3B8' : '#475569';
    ctx.fillText(topLabel, sz / 2, pad - 20);
    ctx.fillText(bottomLabel, sz / 2, sz - pad + 42);
    ctx.textAlign = 'left';
    ctx.fillText(leftLabel, pad, sz / 2 - 14);
    ctx.textAlign = 'right';
    ctx.fillText(rightLabel, sz - pad, sz / 2 - 14);

    for (const pt of points) {
      const px = pad + pt.x * gridW;
      const py = pad + pt.y * gridW;
      ctx.font = '700 22px Inter, sans-serif';
      const w = ctx.measureText(pt.label).width + 32;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.roundRect(px - w / 2, py - 22, w, 44, 22);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pt.label, px, py);
    }

    downloadBlob(await canvasToBlob(c, 'image/png'), `${sanitizeFilename(title)}-quadrant.png`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 min-w-[200px] px-3 py-2 rounded-xl text-sm font-semibold studio-control" />
        <button type="button" onClick={() => setDark((d) => !d)} className="px-3 py-2 rounded-xl text-xs font-semibold studio-control cursor-pointer">{dark ? 'Dark Theme' : 'Light Theme'}</button>
        <button type="button" onClick={exportPng} className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>Export 2× PNG</button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <input value={topLabel} onChange={(e) => setTopLabel(e.target.value)} placeholder="Top axis" className="px-3 py-2 rounded-xl studio-control" />
        <input value={bottomLabel} onChange={(e) => setBottomLabel(e.target.value)} placeholder="Bottom axis" className="px-3 py-2 rounded-xl studio-control" />
        <input value={leftLabel} onChange={(e) => setLeftLabel(e.target.value)} placeholder="Left axis" className="px-3 py-2 rounded-xl studio-control" />
        <input value={rightLabel} onChange={(e) => setRightLabel(e.target.value)} placeholder="Right axis" className="px-3 py-2 rounded-xl studio-control" />
      </div>

      <div
        className={`relative aspect-square max-w-[540px] mx-auto rounded-2xl border select-none touch-none ${dark ? 'bg-[#0B0F19] text-white border-white/15' : 'bg-[#FAF8F5] text-slate-900 border-black/15'}`}
        onPointerMove={(e) => {
          if (!draggingId) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / rect.width));
          const y = Math.max(0.06, Math.min(0.94, (e.clientY - rect.top) / rect.height));
          setPoints((prev) => prev.map((p) => (p.id === draggingId ? { ...p, x, y } : p)));
        }}
        onPointerUp={() => setDraggingId(null)}
        onPointerLeave={() => setDraggingId(null)}
      >
        <div className="absolute inset-y-0 left-1/2 w-px bg-current opacity-20" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-current opacity-20" />
        <span className="absolute top-2 left-1/2 -translate-x-1/2 text-[11px] font-semibold opacity-65">{topLabel}</span>
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] font-semibold opacity-65">{bottomLabel}</span>
        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold opacity-65">{leftLabel}</span>
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold opacity-65">{rightLabel}</span>

        {points.map((pt) => (
          <div
            key={pt.id}
            onPointerDown={() => setDraggingId(pt.id)}
            style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%`, backgroundColor: pt.color, transform: 'translate(-50%, -50%)' }}
            className="absolute px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-lg cursor-grab active:cursor-grabbing flex items-center gap-1.5"
          >
            <span>{pt.label}</span>
            <button type="button" onClick={(e) => { e.stopPropagation(); setPoints((p) => p.filter((x) => x.id !== pt.id)); }} className="opacity-75 hover:opacity-100 cursor-pointer">×</button>
          </div>
        ))}
      </div>

      <div className="flex gap-2 max-w-[540px] mx-auto">
        <input type="text" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Add item to plot..." className="flex-1 px-3 py-2 rounded-xl text-xs studio-control" />
        <button
          type="button"
          onClick={() => {
            if (!newLabel.trim()) return;
            const palette = ['#2563EB', '#10B981', '#F59E0B', '#EC4899', '#7C5CFF'];
            setPoints((p) => [...p, { id: String(Date.now()), label: newLabel.trim(), x: 0.5, y: 0.5, color: palette[p.length % palette.length]! }]);
            setNewLabel('');
          }}
          className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
        >
          Add Point
        </button>
      </div>
    </div>
  );
};

// 23. VIRAL POST STUDIO (CAROUSEL / STAT / QUOTE)
const ViralPostStudioTool: React.FC = () => {
  const [format, setFormat] = useState<'carousel' | 'stat' | 'quote'>('carousel');
  const [theme, setTheme] = useState<'obsidian' | 'paper' | 'cobalt'>('obsidian');
  const [handle, setHandle] = useState('@busybee');
  const [text, setText] = useState('How to ship 10x faster in 2026\n\nKeep everything local in the browser so users never wait on uploads.\n\nCode-split every studio so pages load in under 100ms.\n\nGive every single tool its own static SEO page.');
  const [statNum, setStatNum] = useState('72+');
  const [statCaption, setStatCaption] = useState('Free browser tools running at $0/month infrastructure');

  const palette =
    theme === 'obsidian'
      ? { bg: '#090B10', fg: '#FFFFFF', muted: '#94A3B8', accent: '#F59E0B' }
      : theme === 'paper'
        ? { bg: '#FAF7F0', fg: '#111827', muted: '#4B5563', accent: '#DC2626' }
        : { bg: '#062063', fg: '#FFFFFF', muted: '#BFDBFE', accent: '#38BDF8' };

  const slides = text
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const renderSlideCanvas = (body: string, idx: number, total: number): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1350;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.fillStyle = palette.accent;
    ctx.fillRect(88, 96, 72, 8);
    ctx.font = '600 28px Inter, sans-serif';
    ctx.fillText(format === 'carousel' ? `${idx + 1} / ${total}` : format.toUpperCase(), 88, 154);

    if (format === 'stat') {
      ctx.fillStyle = palette.accent;
      ctx.font = '800 210px Inter, sans-serif';
      ctx.fillText(statNum, 88, 620);
      ctx.fillStyle = palette.fg;
      ctx.font = '600 46px Inter, sans-serif';
      wrapCanvasText(ctx, statCaption, 904).forEach((line, i) => ctx.fillText(line, 88, 740 + i * 64));
    } else {
      ctx.fillStyle = palette.fg;
      ctx.font = idx === 0 ? '800 72px Inter, sans-serif' : '600 54px Inter, sans-serif';
      const lines = wrapCanvasText(ctx, body, 904);
      const startY = idx === 0 ? 480 : 420;
      lines.forEach((line, i) => ctx.fillText(line, 88, startY + i * (idx === 0 ? 90 : 74)));
    }

    ctx.fillStyle = palette.muted;
    ctx.font = '600 28px Inter, sans-serif';
    ctx.fillText(handle, 88, 1254);
    return c;
  };

  const handleExport = async () => {
    if (format === 'carousel' && slides.length > 1) {
      const entries: Array<{ name: string; input: Blob }> = [];
      for (let i = 0; i < slides.length; i++) {
        entries.push({ name: `slide-${String(i + 1).padStart(2, '0')}.png`, input: await canvasToBlob(renderSlideCanvas(slides[i]!, i, slides.length), 'image/png') });
      }
      await downloadZipBundle(entries, 'viral-carousel-slides.zip');
    } else {
      const c = renderSlideCanvas(slides[0] || text, 0, 1);
      downloadBlob(await canvasToBlob(c, 'image/png'), `viral-${format}-card.png`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-xs">
        {([['carousel', 'Carousel Slides (ZIP)'], ['stat', 'Stat Highlight Card'], ['quote', 'Quote Card']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setFormat(id)} className="px-3.5 py-2 rounded-full font-semibold cursor-pointer" style={format === id ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>{label}</button>
        ))}
        <select value={theme} onChange={(e) => setTheme(e.target.value as typeof theme)} className="ml-auto px-3 py-1.5 rounded-xl studio-control font-semibold">
          <option value="obsidian">Obsidian Dark</option>
          <option value="paper">Editorial Paper</option>
          <option value="cobalt">Cobalt Studio</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
        <div className="space-y-3 rounded-2xl p-4 studio-panel text-xs">
          {format === 'stat' ? (
            <>
              <label className="block space-y-1"><span className="font-semibold">Hero Number / Stat</span><input value={statNum} onChange={(e) => setStatNum(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control text-lg font-bold" /></label>
              <label className="block space-y-1"><span className="font-semibold">Caption</span><textarea value={statCaption} onChange={(e) => setStatCaption(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-xl studio-control text-sm" /></label>
            </>
          ) : (
            <label className="block space-y-1">
              <span className="font-semibold">{format === 'carousel' ? `Slide Text (separate slides with blank lines · ${slides.length} slides)` : 'Quote Text'}</span>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className="w-full px-3 py-2 rounded-xl studio-control text-sm" />
            </label>
          )}
          <label className="block space-y-1"><span className="font-semibold">@Handle / Domain</span><input value={handle} onChange={(e) => setHandle(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
          <button type="button" onClick={handleExport} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            {format === 'carousel' ? `Export ${slides.length} Carousel Slides (ZIP)` : 'Export 1080×1350 PNG'}
          </button>
        </div>

        <div className="rounded-2xl p-5 flex flex-col justify-between aspect-[4/5] max-h-[460px] mx-auto w-full shadow-lg" style={{ backgroundColor: palette.bg, color: palette.fg }}>
          <div>
            <div className="w-10 h-1.5 rounded-full mb-3" style={{ backgroundColor: palette.accent }} />
            <div className="text-xs font-mono-tabular font-bold" style={{ color: palette.accent }}>
              {format === 'carousel' ? `1 / ${Math.max(1, slides.length)}` : format.toUpperCase()}
            </div>
          </div>
          <div>
            {format === 'stat' ? (
              <>
                <div className="text-6xl font-black tracking-tight" style={{ color: palette.accent }}>{statNum}</div>
                <div className="text-lg font-semibold mt-3 leading-snug">{statCaption}</div>
              </>
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold leading-tight">{slides[0] || text}</div>
            )}
          </div>
          <div className="text-xs font-semibold" style={{ color: palette.muted }}>{handle}</div>
        </div>
      </div>
    </div>
  );
};

// 24. YOUTUBE THUMBNAIL PREVIEWER
const YoutubeThumbnailPreviewTool: React.FC = () => {
  const [thumbA, setThumbA] = useState<string | null>(null);
  useEffect(()=>()=>{if(thumbA)URL.revokeObjectURL(thumbA);},[thumbA]);
  const [title, setTitle] = useState('I Built 78 Free Browser Tools That Run Completely Offline');
  const [channel, setChannel] = useState('DEmotion Studio');
  const [duration, setDuration] = useState('12:48');
  const [dark, setDark] = useState(true);
  const [safeZone, setSafeZone] = useState(true);

  const loadThumb = (f: File | undefined) => {
    if (f) setThumbA(URL.createObjectURL(f));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl p-4 studio-panel text-xs">
        <label className="sm:col-span-2 space-y-1">
          <span className="font-semibold">Video Title ({title.length} chars {title.length > 60 ? '· may truncate on mobile' : '· crisp'})</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control text-sm" />
        </label>
        <label className="space-y-1"><span className="font-semibold">Channel</span><input value={channel} onChange={(e) => setChannel(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="space-y-1"><span className="font-semibold">Duration</span><input value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="sm:col-span-2 rounded-xl border border-dashed p-2.5 text-center cursor-pointer studio-control font-semibold">
          <input type="file" accept="image/*" className="hidden" onChange={(e) => loadThumb(e.target.files?.[0])} />
          {thumbA ? 'Replace Thumbnail Image' : 'Upload 16:9 Thumbnail (PNG/JPG)'}
        </label>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} /><span>YouTube Dark Mode</span></label>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={safeZone} onChange={(e) => setSafeZone(e.target.checked)} /><span>Timestamp Safe Zone</span></label>
      </div>

      <div className={`rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-3 gap-6 ${dark ? 'bg-[#0F0F0F] text-white' : 'bg-white text-slate-900 border border-black/10'}`}>
        <div className="lg:col-span-2 space-y-2">
          <div className="text-[11px] font-mono-tabular opacity-60">DESKTOP HOME FEED</div>
          <div className="max-w-[380px] space-y-2.5">
            <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-800 flex items-center justify-center">
              {thumbA ? <img src={thumbA} alt="Thumbnail preview" className="w-full h-full object-cover" /> : <span className="text-xs opacity-60">Upload thumbnail to preview</span>}
              <span className={`absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-black/85 text-white ${safeZone ? 'ring-2 ring-red-500' : ''}`}>{duration}</span>
            </div>
            <div className="flex gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-600 shrink-0 flex items-center justify-center text-xs font-bold text-white">{channel.slice(0, 2).toUpperCase()}</div>
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-snug line-clamp-2">{title}</div>
                <div className="text-xs opacity-65 mt-0.5">{channel} · 142K views · 3 hours ago</div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-mono-tabular opacity-60">SIDEBAR / UP NEXT</div>
          <div className="flex gap-2.5">
            <div className="relative w-40 aspect-video rounded-lg overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center">
              {thumbA ? <img src={thumbA} alt="Sidebar preview" className="w-full h-full object-cover" /> : <span className="text-[10px] opacity-60">16:9</span>}
              <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded text-[10px] font-semibold bg-black/85 text-white">{duration}</span>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold leading-snug line-clamp-2">{title}</div>
              <div className="text-[11px] opacity-65 mt-1">{channel}</div>
              <div className="text-[11px] opacity-65">142K views</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 25. INVOICE PDF GENERATOR
const InvoicePdfTool: React.FC = () => {
  const [fromName, setFromName] = useState('DEmotion Studio');
  const [toName, setToName] = useState('Acme Media Inc.');
  const [invNum, setInvNum] = useState('INV-2026-001');
  const [dueDate, setDueDate] = useState('2026-12-20');
  const [currency, setCurrency] = useState('USD');
  const [taxPct, setTaxPct] = useState(0);
  const [notes, setNotes] = useState('Payment due within 14 days via bank wire or Wise.');
  const [items, setItems] = useState([
    { desc: 'Motion Graphics Package (4 Reels)', qty: 1, rate: 1800 },
    { desc: 'Color Grade & Audio Mastering', qty: 2, rate: 350 },
  ]);

  const subtotal = items.reduce((sum, it) => sum + it.qty * it.rate, 0);
  const tax = (subtotal * taxPct) / 100;
  const total = subtotal + tax;

  const exportPdf = async () => {
    const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const regular = await doc.embedFont(StandardFonts.Helvetica);

    page.drawText('INVOICE', { x: 48, y: 780, size: 28, font: bold, color: rgb(0.05, 0.1, 0.25) });
    page.drawText(`${invNum} · Due ${dueDate}`, { x: 48, y: 758, size: 10, font: regular, color: rgb(0.4, 0.45, 0.55) });
    page.drawText(`From: ${fromName}`, { x: 48, y: 718, size: 11, font: bold });
    page.drawText(`Bill To: ${toName}`, { x: 320, y: 718, size: 11, font: bold });

    let y = 665;
    page.drawRectangle({ x: 48, y: y - 6, width: 499, height: 24, color: rgb(0.95, 0.96, 0.98) });
    page.drawText('Description', { x: 56, y: y + 2, size: 10, font: bold });
    page.drawText('Qty', { x: 350, y: y + 2, size: 10, font: bold });
    page.drawText('Rate', { x: 410, y: y + 2, size: 10, font: bold });
    page.drawText('Amount', { x: 480, y: y + 2, size: 10, font: bold });
    y -= 28;

    for (const it of items) {
      page.drawText(it.desc.slice(0, 48), { x: 56, y, size: 10, font: regular });
      page.drawText(String(it.qty), { x: 350, y, size: 10, font: regular });
      page.drawText(`${currency} ${it.rate.toFixed(2)}`, { x: 400, y, size: 10, font: regular });
      page.drawText(`${currency} ${(it.qty * it.rate).toFixed(2)}`, { x: 472, y, size: 10, font: bold });
      y -= 22;
    }

    y -= 18;
    page.drawText(`Subtotal: ${currency} ${subtotal.toFixed(2)}`, { x: 380, y, size: 10, font: regular });
    y -= 18;
    page.drawText(`Tax (${taxPct}%): ${currency} ${tax.toFixed(2)}`, { x: 380, y, size: 10, font: regular });
    y -= 24;
    page.drawText(`Total Due: ${currency} ${total.toFixed(2)}`, { x: 380, y, size: 13, font: bold, color: rgb(0.05, 0.1, 0.25) });

    page.drawText(`Notes: ${notes.slice(0, 95)}`, { x: 48, y: 96, size: 9, font: regular, color: rgb(0.4, 0.45, 0.55) });

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${sanitizeFilename(invNum)}.pdf`);
  };

  return (
    <div className="space-y-4 rounded-2xl p-4 sm:p-5 studio-panel text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="space-y-1"><span className="font-semibold">From (Your Studio)</span><input value={fromName} onChange={(e) => setFromName(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="space-y-1"><span className="font-semibold">Bill To (Client)</span><input value={toName} onChange={(e) => setToName(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="space-y-1"><span className="font-semibold">Invoice #</span><input value={invNum} onChange={(e) => setInvNum(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Due Date</span><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
      </div>

      <div className="space-y-2">
        <div className="font-semibold">Line Items</div>
        {items.map((it, i) => (
          <div key={i} className="grid grid-cols-12 gap-2 items-center">
            <input value={it.desc} onChange={(e) => setItems((p) => p.map((x, idx) => (idx === i ? { ...x, desc: e.target.value } : x)))} placeholder="Deliverable" className="col-span-6 px-3 py-2 rounded-xl studio-control" />
            <input type="number" min={1} value={it.qty} onChange={(e) => setItems((p) => p.map((x, idx) => (idx === i ? { ...x, qty: Number(e.target.value) } : x)))} className="col-span-2 px-2 py-2 rounded-xl studio-control font-mono-tabular" />
            <input type="number" min={0} value={it.rate} onChange={(e) => setItems((p) => p.map((x, idx) => (idx === i ? { ...x, rate: Number(e.target.value) } : x)))} className="col-span-3 px-2 py-2 rounded-xl studio-control font-mono-tabular" />
            <button type="button" onClick={() => setItems((p) => p.filter((_, idx) => idx !== i))} className="col-span-1 text-red-500 flex justify-center cursor-pointer"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => setItems((p) => [...p, { desc: 'Additional Deliverable', qty: 1, rate: 250 }])} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl studio-control font-semibold cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add Line Item
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <label className="space-y-1">
          <span className="font-semibold">Currency</span>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control">
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="INR">INR (Rs)</option>
            <option value="CAD">CAD</option>
          </select>
        </label>
        <label className="space-y-1"><span className="font-semibold">Tax %</span><input type="number" min={0} max={50} value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <div className="p-2.5 rounded-xl studio-control text-right font-mono-tabular font-bold text-sm">
          Total: {currency} {total.toFixed(2)}
        </div>
      </div>

      <label className="block space-y-1"><span className="font-semibold">Payment Notes</span><input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>

      <button type="button" onClick={exportPdf} className="w-full py-3 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
        <Download className="w-4 h-4" /> Download Vector Invoice PDF
      </button>
    </div>
  );
};

// 26. CREATOR MEDIA KIT PDF
const MediaKitBuilderTool: React.FC = () => {
  const [name, setName] = useState('Harsh Kapoor · DEmotion');
  const [tagline, setTagline] = useState('Motion Design, After Effects Tooling & Creator Tech');
  const [bio, setBio] = useState('Helping video editors, motion designers, and technical creators ship faster with honest reviews, workflows, and browser tools.');
  const [stats, setStats] = useState([
    { label: 'Monthly Views', value: '1.8M+' },
    { label: 'Subscribers', value: '85K' },
    { label: 'Avg Engagement', value: '6.4%' },
    { label: 'Core Audience', value: 'US/EU/IN' },
  ]);
  const [packages, setPackages] = useState([
    { title: '60s Dedicated Integration', price: '$2,400', detail: 'Mid-roll integration + pinned comment + link tracking' },
    { title: 'Dedicated Deep-Dive Video', price: '$4,800', detail: 'Full 8-12 min workflow showcase + social cutdowns' },
  ]);
  const [contact, setContact] = useState('partners@trydemotion.com');

  const exportPdf = async () => {
    const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const regular = await doc.embedFont(StandardFonts.Helvetica);

    page.drawRectangle({ x: 0, y: 720, width: 595.28, height: 122, color: rgb(0.03, 0.12, 0.38) });
    page.drawText('CREATOR MEDIA KIT', { x: 48, y: 806, size: 10, font: bold, color: rgb(0.56, 0.78, 1) });
    page.drawText(name.slice(0, 48), { x: 48, y: 774, size: 24, font: bold, color: rgb(1, 1, 1) });
    page.drawText(tagline.slice(0, 74), { x: 48, y: 746, size: 11, font: regular, color: rgb(0.85, 0.9, 1) });

    page.drawText('ABOUT', { x: 48, y: 682, size: 10, font: bold, color: rgb(0.35, 0.4, 0.5) });
    page.drawText(bio.slice(0, 95), { x: 48, y: 662, size: 11, font: regular });
    if (bio.length > 95) page.drawText(bio.slice(95, 190), { x: 48, y: 646, size: 11, font: regular });

    stats.forEach((st, i) => {
      const x = 48 + i * 128;
      page.drawRectangle({ x, y: 548, width: 118, height: 68, color: rgb(0.95, 0.96, 0.98) });
      page.drawText(st.value, { x: x + 12, y: 584, size: 18, font: bold, color: rgb(0.05, 0.12, 0.35) });
      page.drawText(st.label, { x: x + 12, y: 562, size: 9, font: regular, color: rgb(0.4, 0.45, 0.55) });
    });

    page.drawText('SPONSORSHIP PACKAGES', { x: 48, y: 502, size: 10, font: bold, color: rgb(0.35, 0.4, 0.5) });
    let y = 468;
    for (const pkg of packages) {
      page.drawRectangle({ x: 48, y: y - 22, width: 499, height: 54, color: rgb(0.97, 0.97, 0.99) });
      page.drawText(pkg.title, { x: 60, y: y + 10, size: 12, font: bold });
      page.drawText(pkg.price, { x: 470, y: y + 10, size: 12, font: bold, color: rgb(0.05, 0.45, 0.25) });
      page.drawText(pkg.detail.slice(0, 78), { x: 60, y: y - 8, size: 9.5, font: regular, color: rgb(0.35, 0.4, 0.5) });
      y -= 68;
    }

    page.drawText(`Bookings & Inquiries: ${contact}`, { x: 48, y: 64, size: 11, font: bold, color: rgb(0.05, 0.12, 0.35) });
    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${sanitizeFilename(name)}-media-kit.pdf`);
  };

  return (
    <div className="space-y-4 rounded-2xl p-4 sm:p-5 studio-panel text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1"><span className="font-semibold">Creator / Brand Name</span><input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="space-y-1"><span className="font-semibold">Booking Email</span><input value={contact} onChange={(e) => setContact(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="sm:col-span-2 space-y-1"><span className="font-semibold">Niche Tagline</span><input value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="sm:col-span-2 space-y-1"><span className="font-semibold">Short Bio</span><textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stats.map((s, i) => (
          <div key={i} className="p-2.5 rounded-xl studio-control space-y-1">
            <input value={s.value} onChange={(e) => setStats((p) => p.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x)))} className="w-full font-bold text-sm bg-transparent outline-none" />
            <input value={s.label} onChange={(e) => setStats((p) => p.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)))} className="w-full text-[11px] opacity-75 bg-transparent outline-none" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <div className="font-semibold">Sponsorship Packages</div>
        {packages.map((pkg, i) => (
          <div key={i} className="grid grid-cols-12 gap-2">
            <input value={pkg.title} onChange={(e) => setPackages((p) => p.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)))} className="col-span-4 px-3 py-2 rounded-xl studio-control" />
            <input value={pkg.price} onChange={(e) => setPackages((p) => p.map((x, idx) => (idx === i ? { ...x, price: e.target.value } : x)))} className="col-span-2 px-3 py-2 rounded-xl studio-control font-mono-tabular" />
            <input value={pkg.detail} onChange={(e) => setPackages((p) => p.map((x, idx) => (idx === i ? { ...x, detail: e.target.value } : x)))} className="col-span-6 px-3 py-2 rounded-xl studio-control" />
          </div>
        ))}
      </div>
      <button type="button" onClick={exportPdf} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
        Download 1-Page Media Kit PDF
      </button>
    </div>
  );
};

// 27. CLIENT PROPOSAL PDF
const ProposalPdfTool: React.FC = () => {
  const [studio, setStudio] = useState('DEmotion Creative');
  const [client, setClient] = useState('Horizon SaaS');
  const [project, setProject] = useState('Q1 Launch Video & Social Cutdown Retainer');
  const [summary, setSummary] = useState('End-to-end editing, motion graphics, and 9:16 social reframing for weekly product launches.');
  const [deliverables, setDeliverables] = useState('1. Four 60s hero launch videos (16:9 + 9:16)\n2. Custom animated lower-thirds & captions\n3. 48-hour revision turnaround');
  const [fee, setFee] = useState('$4,500 / month');
  const [terms, setTerms] = useState('50% upfront upon signature, 50% upon final delivery. 30-day cancellation notice.');

  const exportPdf = async () => {
    const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const regular = await doc.embedFont(StandardFonts.Helvetica);

    page.drawText('PROJECT PROPOSAL', { x: 48, y: 786, size: 10, font: bold, color: rgb(0.15, 0.35, 0.85) });
    page.drawText(project.slice(0, 52), { x: 48, y: 758, size: 20, font: bold });
    page.drawText(`Prepared by ${studio} for ${client} · ${new Date().toISOString().slice(0, 10)}`, { x: 48, y: 734, size: 10, font: regular, color: rgb(0.4, 0.45, 0.55) });

    page.drawText('EXECUTIVE SUMMARY', { x: 48, y: 690, size: 10, font: bold });
    page.drawText(summary.slice(0, 95), { x: 48, y: 670, size: 11, font: regular });

    page.drawText('SCOPE & DELIVERABLES', { x: 48, y: 620, size: 10, font: bold });
    let y = 598;
    for (const line of deliverables.split('\n').filter(Boolean)) {
      page.drawText(line.slice(0, 86), { x: 56, y, size: 11, font: regular });
      y -= 22;
    }

    y -= 24;
    page.drawRectangle({ x: 48, y: y - 14, width: 499, height: 48, color: rgb(0.95, 0.96, 0.98) });
    page.drawText('INVESTMENT', { x: 60, y: y + 14, size: 9, font: bold, color: rgb(0.4, 0.45, 0.55) });
    page.drawText(fee, { x: 60, y: y - 4, size: 15, font: bold, color: rgb(0.05, 0.12, 0.35) });

    y -= 64;
    page.drawText('TERMS & SCHEDULE', { x: 48, y, size: 10, font: bold });
    page.drawText(terms.slice(0, 95), { x: 48, y: y - 20, size: 10, font: regular });

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${sanitizeFilename(client)}-proposal.pdf`);
  };

  return (
    <div className="space-y-3 rounded-2xl p-4 sm:p-5 studio-panel text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1"><span className="font-semibold">Your Studio</span><input value={studio} onChange={(e) => setStudio(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="space-y-1"><span className="font-semibold">Client Name</span><input value={client} onChange={(e) => setClient(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="sm:col-span-2 space-y-1"><span className="font-semibold">Project Title</span><input value={project} onChange={(e) => setProject(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="sm:col-span-2 space-y-1"><span className="font-semibold">Executive Summary</span><textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="sm:col-span-2 space-y-1"><span className="font-semibold">Deliverables (one per line)</span><textarea value={deliverables} onChange={(e) => setDeliverables(e.target.value)} rows={4} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
        <label className="space-y-1"><span className="font-semibold">Investment / Fee</span><input value={fee} onChange={(e) => setFee(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control font-semibold" /></label>
        <label className="space-y-1"><span className="font-semibold">Payment Terms</span><input value={terms} onChange={(e) => setTerms(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
      </div>
      <button type="button" onClick={exportPdf} className="w-full py-3 rounded-2xl text-sm font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
        Download Vector Proposal PDF
      </button>
    </div>
  );
};

// 28. QR CODE STUDIO
const QrCodeGeneratorTool: React.FC = () => {
  const [kind, setKind] = useState<'url' | 'wifi' | 'email'>('url');
  const [text, setText] = useState('https://trydemotion.com/busybee-video/');
  const [ssid, setSsid] = useState('StudioWiFi');
  const [wifiPass, setWifiPass] = useState('');
  const [fg, setFg] = useState('#090B10');
  const [bg, setBg] = useState('#FFFFFF');
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [svgStr, setSvgStr] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const payload =
    kind === 'wifi'
      ? `WIFI:T:WPA;S:${ssid};P:${wifiPass};;`
      : kind === 'email'
        ? `mailto:${text}`
        : text || 'https://trydemotion.com';

  useEffect(() => {
    let active = true;
    import('qrcode').then(async (QRCode) => {
      if (!active) return;
      const svg = await QRCode.toString(payload, { type: 'svg', color: { dark: fg, light: bg }, errorCorrectionLevel: ecLevel, margin: 2 });
      if (active) setSvgStr(svg);
      if (canvasRef.current) {
        await QRCode.toCanvas(canvasRef.current, payload, { width: 1024, color: { dark: fg, light: bg }, errorCorrectionLevel: ecLevel, margin: 2 });
        canvasRef.current.style.width = '100%';
        canvasRef.current.style.maxWidth = '224px';
        canvasRef.current.style.height = 'auto';
      }
    });
    return () => { active = false; };
  }, [payload, fg, bg, ecLevel]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
      <div className="space-y-3 rounded-2xl p-4 studio-panel text-xs">
        <div className="flex gap-2">
          {([['url', 'URL / Text'], ['wifi', 'Wi-Fi Network'], ['email', 'Email']] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setKind(id)} className="px-3 py-1.5 rounded-full font-semibold cursor-pointer" style={kind === id ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>{label}</button>
          ))}
        </div>

        {kind === 'wifi' ? (
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="font-semibold">Wi-Fi Name (SSID)</span><input value={ssid} onChange={(e) => setSsid(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
            <label className="space-y-1"><span className="font-semibold">Password</span><input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control" /></label>
          </div>
        ) : (
          <label className="block space-y-1"><span className="font-semibold">{kind === 'email' ? 'Email Address' : 'URL or Text'}</span><input value={text} onChange={(e) => setText(e.target.value)} className="w-full px-3 py-2 rounded-xl studio-control text-sm" /></label>
        )}

        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1"><span className="font-semibold">Foreground</span><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="w-full h-9 rounded-xl cursor-pointer" /></label>
          <label className="space-y-1"><span className="font-semibold">Background</span><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-full h-9 rounded-xl cursor-pointer" /></label>
          <label className="space-y-1">
            <span className="font-semibold">Error Correction</span>
            <select value={ecLevel} onChange={(e) => setEcLevel(e.target.value as typeof ecLevel)} className="w-full px-2 py-2 rounded-xl studio-control">
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </label>
        </div>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={() => downloadBlob(new Blob([svgStr], { type: 'image/svg+xml' }), 'qr-busybee.svg')} className="flex-1 py-2.5 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
            Download Vector SVG
          </button>
          <button type="button" onClick={async () => { if (canvasRef.current) downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), 'qr-busybee-1024.png'); }} className="flex-1 py-2.5 rounded-xl font-semibold studio-control cursor-pointer">
            Download 1024px PNG
          </button>
        </div>
      </div>

      <div className="rounded-2xl p-6 studio-panel flex flex-col items-center justify-center gap-3">
        <canvas ref={canvasRef} className="w-56 h-56 rounded-xl shadow border border-black/10" />
        <div className="inline-flex items-center gap-1.5 text-[11px] opacity-70 font-mono-tabular">
          <QrCode className="w-3.5 h-3.5" /> Direct payload · Never expires
        </div>
      </div>
    </div>
  );
};

export const GraphicsStudioTool: React.FC<{ toolId: SuiteToolId }> = ({ toolId }) => {
  switch (toolId) {
    case 'tier-list-maker': return <TierListMakerTool />;
    case 'quadrant-maker': return <QuadrantMakerTool />;
    case 'viral-post-studio': return <ViralPostStudioTool />;
    case 'youtube-thumbnail-preview': return <YoutubeThumbnailPreviewTool />;
    case 'invoice-pdf-generator': return <InvoicePdfTool />;
    case 'media-kit-builder': return <MediaKitBuilderTool />;
    case 'proposal-pdf-generator': return <ProposalPdfTool />;
    case 'qr-code-generator': return <QrCodeGeneratorTool />;
    default: return <TierListMakerTool />;
  }
};
