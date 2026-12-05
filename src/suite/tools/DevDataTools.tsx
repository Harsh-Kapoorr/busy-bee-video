import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Check, Download, RefreshCw } from 'lucide-react';
import { useSafeRegex } from '../useSafeRegex';
import type { SuiteToolId } from '@/data/suite-tools';
import { parseDocument, stringify as stringifyYaml } from 'yaml';
import { copyText, downloadBlob } from '../suiteUtils';

function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

function toCsvCell(val: unknown): string {
  const s = val == null ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// 33. JSON FORMATTER & TS GENERATOR
const JsonFormatterTool: React.FC = () => {
  const [input, setInput] = useState('{"product":"Busy Bee","tools":72,"localOnly":true,"studios":["video","pdf","image","graphics","audio","dev"]}');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const sortKeysDeep = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sortKeysDeep);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.keys(v as Record<string, unknown>).sort().map((k) => [k, sortKeysDeep((v as Record<string, unknown>)[k])]));
    }
    return v;
  };

  const toTsType = (val: unknown): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) return val.length ? `${toTsType(val[0])}[]` : 'unknown[]';
    if (typeof val === 'object') {
      const fields = Object.entries(val as Record<string, unknown>).map(([k, v]) => `  ${k}: ${toTsType(v)};`).join('\n');
      return `{\n${fields}\n}`;
    }
    return typeof val;
  };

  const run = (mode: 'pretty2' | 'pretty4' | 'minify' | 'sort' | 'ts') => {
    try {
      const parsed = JSON.parse(input);
      setError(null);
      if (mode === 'pretty2') setOutput(JSON.stringify(parsed, null, 2));
      else if (mode === 'pretty4') setOutput(JSON.stringify(parsed, null, 4));
      else if (mode === 'minify') setOutput(JSON.stringify(parsed));
      else if (mode === 'sort') setOutput(JSON.stringify(sortKeysDeep(parsed), null, 2));
      else setOutput(`export interface RootPayload ${toTsType(parsed)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={() => run('pretty2')} className="px-3.5 py-2 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>Format (2 spaces)</button>
        <button type="button" onClick={() => run('minify')} className="px-3.5 py-2 rounded-xl font-semibold studio-control cursor-pointer">Minify</button>
        <button type="button" onClick={() => run('sort')} className="px-3.5 py-2 rounded-xl font-semibold studio-control cursor-pointer">Sort Keys</button>
        <button type="button" onClick={() => run('ts')} className="px-3.5 py-2 rounded-xl font-semibold studio-control cursor-pointer">To TypeScript</button>
        {output && (
          <button type="button" onClick={async () => { await copyText(output); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="ml-auto px-3 py-2 rounded-xl studio-control inline-flex items-center gap-1 font-semibold cursor-pointer">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
      {error && <div className="rounded-xl p-3 text-xs bg-red-500/10 text-red-600 font-mono-tabular">{error}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={12} placeholder="Paste JSON..." className="w-full p-3.5 rounded-2xl font-mono-tabular text-xs studio-control" />
        <textarea value={output} readOnly rows={12} placeholder="Formatted output appears here..." className="w-full p-3.5 rounded-2xl font-mono-tabular text-xs studio-panel" />
      </div>
    </div>
  );
};

// 34. CSV <-> JSON & MARKDOWN TABLE
const CsvJsonConverterTool: React.FC = () => {
  const [input, setInput] = useState('name,studio,price\nMerge PDF,PDF,0\nCompress Video,Video,0\nScreenshot Studio,Image,0');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const csvToJson = () => {
    const rows = parseCsvRows(input);
    if (rows.length < 2) { setError('Need at least a header row and 1 data row.'); return; }
    setError(null);
    const headers = rows[0]!;
    const data = rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h.trim(), r[i] ?? ''])));
    setOutput(JSON.stringify(data, null, 2));
  };

  const jsonToCsv = () => {
    try {
      const arr = JSON.parse(input);
      if (!Array.isArray(arr) || !arr.length) throw new Error('JSON must be a non-empty array of objects.');
      const headers = Array.from(new Set(arr.flatMap((o) => Object.keys(o))));
      const lines = [headers.map(toCsvCell).join(','), ...arr.map((row) => headers.map((h) => toCsvCell(row[h])).join(','))];
      setError(null);
      setOutput(lines.join('\n'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON array');
    }
  };

  const csvToMarkdown = () => {
    const rows = parseCsvRows(input);
    if (!rows.length) return;
    setError(null);
    const head = `| ${rows[0]!.join(' | ')} |`;
    const sep = `| ${rows[0]!.map(() => '---').join(' | ')} |`;
    const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`);
    setOutput([head, sep, ...body].join('\n'));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={csvToJson} className="px-3.5 py-2 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>CSV → JSON</button>
        <button type="button" onClick={jsonToCsv} className="px-3.5 py-2 rounded-xl font-semibold studio-control cursor-pointer">JSON → CSV</button>
        <button type="button" onClick={csvToMarkdown} className="px-3.5 py-2 rounded-xl font-semibold studio-control cursor-pointer">CSV → Markdown Table</button>
        {output && <button type="button" onClick={() => copyText(output)} className="ml-auto px-3 py-2 rounded-xl studio-control font-semibold cursor-pointer">Copy Output</button>}
      </div>
      {error && <div className="rounded-xl p-3 text-xs bg-red-500/10 text-red-600">{error}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={12} className="w-full p-3.5 rounded-2xl font-mono-tabular text-xs studio-control" />
        <textarea value={output} readOnly rows={12} className="w-full p-3.5 rounded-2xl font-mono-tabular text-xs studio-panel" />
      </div>
    </div>
  );
};

// 35. CSV CLEANER & DEDUPLICATOR
const CsvCleanerTool: React.FC = () => {
  const [raw, setRaw] = useState('email,name,plan\n alex@acme.com , Alex , pro\nalex@acme.com,Alex,pro\n,,\nsam@studio.io, Sam ,free');
  const [trim, setTrim] = useState(true);
  const [dropEmpty, setDropEmpty] = useState(true);
  const [dedupe, setDedupe] = useState(true);

  const cleaned = useMemo(() => {
    const rows = parseCsvRows(raw);
    if (!rows.length) return { csv: '', before: 0, after: 0 };
    const header = rows[0]!.map((c) => (trim ? c.trim() : c));
    let body = rows.slice(1).map((r) => r.map((c) => (trim ? c.trim() : c)));
    const before = body.length;
    if (dropEmpty) body = body.filter((r) => r.some((c) => c.trim() !== ''));
    if (dedupe) {
      const seen = new Set<string>();
      body = body.filter((r) => {
        const key = r.join('\u0000').toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    const csv = [header.map(toCsvCell).join(','), ...body.map((r) => r.map(toCsvCell).join(','))].join('\n');
    return { csv, before, after: body.length };
  }, [raw, trim, dropEmpty, dedupe]);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl p-3.5 studio-panel">
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={trim} onChange={(e) => setTrim(e.target.checked)} /><span>Trim whitespace</span></label>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={dropEmpty} onChange={(e) => setDropEmpty(e.target.checked)} /><span>Drop empty rows</span></label>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} /><span>Deduplicate rows</span></label>
        <span className="ml-auto font-mono-tabular font-semibold">{cleaned.before} → {cleaned.after} rows</span>
        <button type="button" onClick={() => downloadBlob(new Blob([cleaned.csv], { type: 'text/csv' }), 'cleaned.csv')} className="px-3.5 py-2 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          <Download className="w-3.5 h-3.5" /> Download CSV
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={11} className="w-full p-3.5 rounded-2xl font-mono-tabular text-xs studio-control" />
        <textarea value={cleaned.csv} readOnly rows={11} className="w-full p-3.5 rounded-2xl font-mono-tabular text-xs studio-panel" />
      </div>
    </div>
  );
};

// 36. TEXT & CODE DIFF CHECKER
const TextDiffCheckerTool: React.FC = () => {
  const [left, setLeft] = useState('server {\n  listen 80;\n  gzip off;\n  root /var/www/app;\n}');
  const [right, setRight] = useState('server {\n  listen 443 ssl;\n  gzip on;\n  root /var/www/app;\n  http2 on;\n}');
  const [ignoreSpace, setIgnoreSpace] = useState(false);

  const diffRows = useMemo(() => {
    const a = left.split('\n');
    const b = right.split('\n');
    const norm = (s: string) => (ignoreSpace ? s.trim() : s);
    const m = a.length;
    const n = b.length;
    if ((m + 1) * (n + 1) > 1_000_000) return null;
    const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i]![j] = norm(a[i]!) === norm(b[j]!) ? 1 + dp[i + 1]![j + 1]! : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
      }
    }
    const out: Array<{ type: 'same' | 'del' | 'add'; text: string }> = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (norm(a[i]!) === norm(b[j]!)) { out.push({ type: 'same', text: a[i]! }); i++; j++; }
      else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) { out.push({ type: 'del', text: a[i++]! }); }
      else { out.push({ type: 'add', text: b[j++]! }); }
    }
    while (i < m) out.push({ type: 'del', text: a[i++]! });
    while (j < n) out.push({ type: 'add', text: b[j++]! });
    return out;
  }, [left, right, ignoreSpace]);

  const adds = (diffRows ?? []).filter((r) => r.type === 'add').length;
  const dels = (diffRows ?? []).filter((r) => r.type === 'del').length;

  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea value={left} onChange={(e) => setLeft(e.target.value)} rows={8} placeholder="Original text" className="w-full p-3 rounded-2xl font-mono-tabular studio-control" />
        <textarea value={right} onChange={(e) => setRight(e.target.value)} rows={8} placeholder="Modified text" className="w-full p-3 rounded-2xl font-mono-tabular studio-control" />
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={ignoreSpace} onChange={(e) => setIgnoreSpace(e.target.checked)} /><span>Ignore leading/trailing spaces</span></label>
        <span className="font-mono-tabular font-semibold"><span className="text-emerald-600">+{adds} added</span> · <span className="text-red-500">-{dels} removed</span></span>
      </div>
      <div className="rounded-2xl p-3 studio-panel font-mono-tabular space-y-0.5 overflow-x-auto">
        {!diffRows && <p role="alert">These texts contain too many lines to compare safely. Compare smaller sections; your inputs have been kept.</p>}
        {(diffRows ?? []).map((row, idx) => (
          <div key={idx} className={`px-2 py-0.5 rounded whitespace-pre ${row.type === 'add' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : row.type === 'del' ? 'bg-red-500/15 text-red-700 dark:text-red-300' : 'opacity-75'}`}>
            {row.type === 'add' ? '+ ' : row.type === 'del' ? '- ' : '  '}{row.text}
          </div>
        ))}
      </div>
    </div>
  );
};

// 37. LIVE REGEX TESTER
const RegexTesterTool: React.FC = () => {
  const [pattern, setPattern] = useState('(\\d{4}-\\d{2}-\\d{2})');
  const [flags, setFlags] = useState('g');
  const [sample, setSample] = useState('Release v2.0 shipped on 2026-12-03.\nNext audit scheduled for 2027-01-15.');

  const { matches, error } = useSafeRegex(pattern, flags, sample);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-2">
        <input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="RegEx pattern" className="flex-1 min-w-[200px] px-3 py-2 rounded-xl font-mono-tabular studio-control" />
        <input value={flags} onChange={(e) => setFlags(e.target.value.replace(/[^gimsuy]/g, ''))} placeholder="flags" className="w-20 px-3 py-2 rounded-xl font-mono-tabular studio-control" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {([['ISO Date', '(\\d{4}-\\d{2}-\\d{2})'], ['Email', '[\\w.-]+@[\\w.-]+\\.\\w+'], ['URL', 'https?:\\/\\/[^\\s]+'], ['Hex Color', '#[0-9a-fA-F]{6}\\b']] as const).map(([label, pat]) => (
          <button key={label} type="button" onClick={() => setPattern(pat)} className="px-2.5 py-1 rounded-full studio-control font-semibold cursor-pointer">{label}</button>
        ))}
      </div>
      {error && <div role="alert" className="rounded-xl p-3 bg-red-500/10 text-red-600 font-mono-tabular">{error}</div>}
      <textarea value={sample} onChange={(e) => setSample(e.target.value)} rows={6} className="w-full p-3 rounded-2xl font-mono-tabular studio-control" />
      <div className="rounded-2xl p-3.5 studio-panel space-y-1.5">
        <div className="font-semibold">{matches.length} match(es) found</div>
        {matches.map((m, i) => (
          <div key={i} className="p-2 rounded-lg studio-control font-mono-tabular flex flex-wrap justify-between gap-2">
            <span>#{i + 1}: <b>{m.full}</b> (idx {m.index})</span>
            {m.groups.length > 0 && <span className="opacity-75">groups: [{m.groups.join(', ')}]</span>}
          </div>
        ))}
      </div>
    </div>
  );
};

// 38. OFFLINE JWT DECODER
const JwtDecoderTool: React.FC = () => {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); }, []);
  const [token, setToken] = useState('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkJ1c3kgQmVlIiwicm9sZSI6ImNyZWF0b3IiLCJpYXQiOjE3NjQ4MDAwMDAsImV4cCI6MTg5MzQ1NjAwMH0.signature_not_verified_locally');

  const decoded = useMemo(() => {
    try {
      const parts = token.trim().split('.');
      if (parts.length < 2) throw new Error('JWT must contain header.payload.signature');
      const dec = (seg: string) => {
        const b64 = seg.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(seg.length / 4) * 4, '=');
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        return JSON.parse(new TextDecoder().decode(bytes));
      };
      const header = dec(parts[0]!);
      const payload = dec(parts[1]!);
      const exp = typeof payload.exp === 'number' ? new Date(payload.exp * 1000) : null;
      return { header, payload, exp, expired: exp && now !== null ? exp.getTime() < now : null, error: null };
    } catch (e) {
      return { header: null, payload: null, exp: null, expired: null, error: e instanceof Error ? e.message : 'Invalid JWT' };
    }
  }, [token, now]);

  return (
    <div className="space-y-3 text-xs">
      <textarea value={token} onChange={(e) => setToken(e.target.value)} rows={4} placeholder="Paste JWT token..." className="w-full p-3 rounded-2xl font-mono-tabular studio-control" />
      {decoded.error ? (
        <div className="rounded-xl p-3 bg-red-500/10 text-red-600">{decoded.error}</div>
      ) : (
        <div className="space-y-3">
          {decoded.exp && (
            <div className={`inline-flex px-3 py-1 rounded-full font-semibold ${decoded.expired ? 'bg-red-500/15 text-red-600' : 'bg-emerald-500/15 text-emerald-600'}`}>
              {decoded.expired === null ? 'Expiry' : decoded.expired ? 'Expired' : 'Active'} · exp: {decoded.exp.toISOString().replace('T', ' ').replace('.000Z', ' UTC')}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <pre className="p-3.5 rounded-2xl studio-panel font-mono-tabular overflow-x-auto">{JSON.stringify(decoded.header, null, 2)}</pre>
            <pre className="p-3.5 rounded-2xl studio-panel font-mono-tabular overflow-x-auto">{JSON.stringify(decoded.payload, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
};

// 39. BASE64 & URL ENCODER
const Base64UrlEncoderTool: React.FC = () => {
  const [mode, setMode] = useState<'b64' | 'url' | 'file'>('b64');
  const [input, setInput] = useState('Busy Bee · 100% Local Browser Suite 🚀');
  const [output, setOutput] = useState('');

  const b64Encode = () => {
    const bytes = new TextEncoder().encode(input);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    setOutput(btoa(bin));
  };

  const b64Decode = () => {
    try {
      const bytes = Uint8Array.from(atob(input.trim()), (c) => c.charCodeAt(0));
      setOutput(new TextDecoder().decode(bytes));
    } catch {
      setOutput('Error: Invalid Base64 input');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-2">
        {([['b64', 'Base64 UTF-8'], ['url', 'URL Encode/Decode'], ['file', 'File → Data URI']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setMode(id)} className="px-3.5 py-2 rounded-full font-semibold cursor-pointer" style={mode === id ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>{label}</button>
        ))}
      </div>

      {mode === 'file' ? (
        <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer studio-control">
          <input type="file" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => setOutput(String(reader.result ?? ''));
            reader.readAsDataURL(f);
          }} />
          <div className="text-sm font-semibold">Drop any image or file to generate a Base64 Data URI</div>
        </label>
      ) : (
        <div className="space-y-2">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={5} className="w-full p-3 rounded-2xl font-mono-tabular studio-control" />
          <div className="flex gap-2">
            <button type="button" onClick={() => (mode === 'b64' ? b64Encode() : setOutput(encodeURIComponent(input)))} className="px-4 py-2 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>Encode</button>
            <button type="button" onClick={() => { if (mode === 'b64') b64Decode(); else { try { setOutput(decodeURIComponent(input)); } catch { setOutput('Error: Invalid URL-encoded input'); } } }} className="px-4 py-2 rounded-xl font-semibold studio-control cursor-pointer">Decode</button>
          </div>
        </div>
      )}

      {output && (
        <div className="space-y-1.5">
          <div className="flex justify-end"><button type="button" onClick={() => copyText(output)} className="underline font-semibold cursor-pointer">Copy Result</button></div>
          <textarea value={output} readOnly rows={5} className="w-full p-3 rounded-2xl font-mono-tabular studio-panel" />
        </div>
      )}
    </div>
  );
};

// 40. SHA HASH & UUID GENERATOR
const HashUuidGeneratorTool: React.FC = () => {
  const [text, setText] = useState('busy-bee-local-suite');
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [expected, setExpected] = useState('');
  const [uuids, setUuids] = useState<string[]>([]);
  useEffect(() => { setUuids(Array.from({ length: 5 }, () => crypto.randomUUID())); }, []);

  const computeDigests = async (data: BufferSource) => {
    const out: Record<string, string> = {};
    for (const algo of ['SHA-1', 'SHA-256', 'SHA-512']) {
      const buf = await crypto.subtle.digest(algo, data);
      out[algo] = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    setHashes(out);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      <div className="space-y-3 rounded-2xl p-4 studio-panel">
        <div className="font-semibold text-sm">SHA-1 / SHA-256 / SHA-512 Hasher</div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="w-full p-2.5 rounded-xl font-mono-tabular studio-control" />
        <div className="flex gap-2">
          <button type="button" onClick={() => computeDigests(new TextEncoder().encode(text))} className="px-4 py-2 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>Hash Text</button>
          <label className="px-4 py-2 rounded-xl font-semibold studio-control cursor-pointer">
            Hash Local File
            <input type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) await computeDigests(await f.arrayBuffer()); }} />
          </label>
        </div>
        <input value={expected} onChange={(e) => setExpected(e.target.value.trim().toLowerCase())} placeholder="Optional: paste expected SHA-256 to verify match..." className="w-full px-3 py-2 rounded-xl font-mono-tabular studio-control" />
        {Object.entries(hashes).map(([algo, val]) => (
          <div key={algo} className="p-2.5 rounded-xl studio-control space-y-1">
            <div className="flex justify-between font-semibold">
              <span>{algo}</span>
              {expected && val === expected && <span className="text-emerald-600">EXACT MATCH</span>}
              <button type="button" onClick={() => copyText(val)} className="underline cursor-pointer">Copy</button>
            </div>
            <div className="font-mono-tabular break-all opacity-80">{val}</div>
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-2xl p-4 studio-panel">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-sm">Cryptographic UUID v4 Batch</span>
          <button type="button" onClick={() => setUuids(Array.from({ length: 8 }, () => crypto.randomUUID()))} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl studio-control font-semibold cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" /> Regenerate
          </button>
        </div>
        <div className="space-y-1.5 font-mono-tabular">
          {uuids.map((u) => (
            <div key={u} className="flex items-center justify-between px-3 py-2 rounded-xl studio-control">
              <span>{u}</span>
              <button type="button" onClick={() => copyText(u)} className="underline cursor-pointer">Copy</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 41. YAML <-> JSON CONVERTER
const YamlJsonConverterTool: React.FC = () => {
  const [input, setInput] = useState('name: busy-bee-suite\nversion: 2\nprivacy:\n  uploads: false\n  offline: true\nstudios:\n  - video\n  - pdf\n  - image');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const yamlToJson = () => {
    try {
      const doc = parseDocument(input, { uniqueKeys: true });
      if (doc.errors.length) throw doc.errors[0];
      const value = doc.toJS({ maxAliasCount: 100 });
      setOutput(JSON.stringify(value, null, 2));
      setError(null);
    } catch (e) {
      setOutput('');
      setError(e instanceof Error ? e.message : 'Invalid YAML');
    }
  };

  const jsonToYaml = () => {
    try {
      const parsed = JSON.parse(input);
      setError(null);
      setOutput(stringifyYaml(parsed));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-2">
        <button type="button" onClick={yamlToJson} className="px-4 py-2 rounded-xl font-semibold cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>YAML → JSON</button>
        <button type="button" onClick={jsonToYaml} className="px-4 py-2 rounded-xl font-semibold studio-control cursor-pointer">JSON → YAML</button>
        {output && <button type="button" onClick={() => copyText(output)} className="ml-auto px-3 py-2 rounded-xl studio-control font-semibold cursor-pointer">Copy</button>}
      </div>
      {error && <div className="rounded-xl p-3 bg-red-500/10 text-red-600">{error}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={11} className="w-full p-3.5 rounded-2xl font-mono-tabular studio-control" />
        <textarea value={output} readOnly rows={11} className="w-full p-3.5 rounded-2xl font-mono-tabular studio-panel" />
      </div>
    </div>
  );
};

// 42. CRON EXPRESSION EXPLAINER
function matchesCronField(field: string, value: number): boolean {
  if (field === '*') return true;
  return field.split(',').some((part) => {
    if (part.startsWith('*/')) {
      const step = parseInt(part.slice(2), 10);
      return step > 0 && value % step === 0;
    }
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((n) => parseInt(n, 10));
      return a !== undefined && b !== undefined && value >= a && value <= b;
    }
    return parseInt(part, 10) === value;
  });
}

const CronExplainerTool: React.FC = () => {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const [expr, setExpr] = useState('0 9 * * 1-5');

  const analysis = useMemo(() => {
    if (now === null) return { valid: false, summary: 'Calculating local run times…', runs: [] as string[] };
    const parts = expr.trim().split(/\s+/);
    if (parts.length !== 5) return { valid: false, summary: 'Cron must have exactly 5 fields: min hour day month weekday', runs: [] as string[] };
    const [min, hr, dom, mon, dow] = parts as [string, string, string, string, string];
    const summary = `Minute (${min}) · Hour (${hr}) · Day (${dom}) · Month (${mon}) · Weekday (${dow})`;
    const runs: string[] = [];
    const cursor = new Date(now);
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);
    let checks = 0;
    while (runs.length < 5 && checks++ < 525600) {
      if (
        matchesCronField(min, cursor.getMinutes()) &&
        matchesCronField(hr, cursor.getHours()) &&
        matchesCronField(dom, cursor.getDate()) &&
        matchesCronField(mon, cursor.getMonth() + 1) &&
        matchesCronField(dow, cursor.getDay())
      ) {
        runs.push(cursor.toLocaleString());
      }
      cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return { valid: true, summary, runs };
  }, [expr, now]);

  return (
    <div className="space-y-4 text-xs">
      <input value={expr} onChange={(e) => setExpr(e.target.value)} className="w-full px-4 py-3 rounded-2xl text-lg font-mono-tabular font-bold studio-control" />
      <div className="flex flex-wrap gap-1.5">
        {([['Every 5 mins', '*/5 * * * *'], ['Hourly', '0 * * * *'], ['Weekdays 9 AM', '0 9 * * 1-5'], ['Daily Midnight', '0 0 * * *'], ['Monthly 1st', '0 0 1 * *']] as const).map(([label, c]) => (
          <button key={label} type="button" onClick={() => setExpr(c)} className="px-3 py-1.5 rounded-full studio-control font-semibold cursor-pointer">{label} ({c})</button>
        ))}
      </div>
      <div className="rounded-2xl p-4 studio-panel space-y-2">
        <div className="font-semibold text-sm">{analysis.summary}</div>
        {analysis.valid && (
          <div className="space-y-1 pt-1">
            <div className="opacity-70 font-semibold">Next 5 local run timestamps:</div>
            {analysis.runs.map((r, i) => (
              <div key={i} className="font-mono-tabular px-3 py-1.5 rounded-lg studio-control">{i + 1}. {r}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const DevDataTool: React.FC<{ toolId: SuiteToolId }> = ({ toolId }) => {
  switch (toolId) {
    case 'json-formatter': return <JsonFormatterTool />;
    case 'csv-json-converter': return <CsvJsonConverterTool />;
    case 'csv-cleaner': return <CsvCleanerTool />;
    case 'text-diff-checker': return <TextDiffCheckerTool />;
    case 'regex-tester': return <RegexTesterTool />;
    case 'jwt-decoder': return <JwtDecoderTool />;
    case 'base64-url-encoder': return <Base64UrlEncoderTool />;
    case 'hash-uuid-generator': return <HashUuidGeneratorTool />;
    case 'yaml-json-converter': return <YamlJsonConverterTool />;
    case 'cron-explainer': return <CronExplainerTool />;
    default: return <JsonFormatterTool />;
  }
};
