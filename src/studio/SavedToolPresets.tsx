import React, { useEffect, useState } from 'react';
import { useStudioStore } from '@/store/studioStore';
import type { ToolId } from '@/engine/types';

const STORAGE_KEY = 'busybee-presets-v1';
type State = ReturnType<typeof useStudioStore.getState>;
const KEYS: Partial<Record<ToolId, keyof State>> = {
  compress: 'compress', trim: 'trim', convert: 'convert', 'iphone-fix': 'iphoneFix',
  'extract-audio': 'extractAudio', mute: 'mute', 'resize-crop': 'resizeCrop', gif: 'gif', merge: 'merge',
  'rotate-speed': 'rotateSpeed', 'strip-metadata': 'stripMetadata', 'extract-frames': 'extractFrames',
  'volume-boost': 'volumeBoost', 'loop-video': 'loopVideo', 'reverse-video': 'reverseVideo',
  watermark: 'watermark', 'color-filter': 'colorFilter', 'replace-audio': 'replaceAudio',
  'blur-video': 'blurVideo', 'fade-video': 'fadeVideo', 'split-video': 'splitVideo', timelapse: 'timelapse',
  letterbox: 'letterbox', 'change-fps': 'changeFps', 'image-to-video': 'imageToVideo',
  vignette: 'vignette', 'frame-video': 'frameVideo', 'normalize-audio': 'normalizeAudio',
};
type Settings = Record<string, unknown>;
interface SavedPreset { id: string; tool: ToolId; name: string; settings: Settings }

function plainSettings(value: unknown): Settings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([key, v]) =>
    !/file$/i.test(key) && !['__proto__', 'constructor', 'prototype'].includes(key) &&
    (typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (v !== null && typeof v === 'object' && !(v instanceof File)))
  ).map(([key, v]) => [key, typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v]));
}

export const SavedToolPresets: React.FC = () => {
  const tool = useStudioStore(s => s.activeTool);
  const busy = useStudioStore(s => s.isProcessing);
  const [presets, setPresets] = useState<SavedPreset[]>([]);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(parsed)) setPresets(parsed.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.tool === 'string' && p.settings && typeof p.settings === 'object').slice(0, 100));
    } catch { /* Corrupt/disabled storage leaves presets empty. */ }
  }, []);
  useEffect(() => { setSelected(''); setNotice(''); setName(''); }, [tool]);
  const persist = (next: SavedPreset[]) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setPresets(next); return true; }
    catch { setNotice('Browser storage is unavailable or full. Your file is still loaded.'); return false; }
  };
  if (tool === 'video-inspector') return null;
  const available = presets.filter(p => p.tool === tool);
  const save = () => {
    const state = useStudioStore.getState();
    const key = KEYS[tool];
    const settings = tool === 'batch'
      ? { batchOperation: state.batchOperation, compress: plainSettings(state.compress), convert: plainSettings(state.convert), extractAudio: plainSettings(state.extractAudio), stripMetadata: plainSettings(state.stripMetadata) }
      : plainSettings(key ? state[key] : {});
    const label = name.trim().slice(0, 60);
    if (!label) { setNotice('Name your preset first.'); return; }
    const existing = presets.find(p => p.tool === tool && p.name === label);
    const preset = { id: existing?.id ?? crypto.randomUUID(), tool, name: label, settings };
    const next = [...presets.filter(p => p.id !== preset.id), preset];
    if (next.length > 100) { setNotice('Delete a preset before saving more than 100.'); return; }
    if (persist(next)) { setSelected(preset.id); setNotice('Settings saved on this device. Media files are never saved in presets.'); }
  };
  const apply = () => {
    const preset = available.find(p => p.id === selected);
    if (!preset) return;
    const state = useStudioStore.getState();
    const key = KEYS[tool];
    if (tool === 'batch') {
      const p = preset.settings;
      if (['compress', 'convert', 'mute', 'extract-audio', 'strip-metadata'].includes(String(p.batchOperation))) state.setBatchOperation(p.batchOperation as State['batchOperation']);
      for (const k of ['compress', 'convert', 'extractAudio', 'stripMetadata'] as const) {
        useStudioStore.setState({ [k]: { ...state[k], ...plainSettings(p[k]) } });
      }
    } else if (key) {
      const settings = plainSettings(preset.settings);
      const duration = state.probe?.duration;
      if (duration && (tool === 'trim' || tool === 'gif')) {
        settings.startSec = Math.max(0, Math.min(Number(settings.startSec) || 0, Math.max(0, duration - 0.1)));
        settings.endSec = Math.min(duration, Math.max(Number(settings.startSec) + 0.1, Number(settings.endSec) || duration));
      }
      const optionalKeys = tool === 'extract-audio' ? ['sampleRate', 'numberOfChannels', 'startSec', 'endSec', 'trackNumber'] : tool === 'blur-video' ? ['startSec', 'endSec', 'keyframes', 'regions'] : tool === 'extract-frames' ? ['imageQuality'] : [];
      const resets = Object.fromEntries(optionalKeys.filter(k => !(k in settings)).map(k => [k, undefined]));
      useStudioStore.setState({ [key]: { ...plainSettings(state[key]), ...resets, ...settings } });
    }
    setNotice('Preset applied. Attached files stay on this device.');
  };
  return <details className="rounded-xl studio-control p-3" data-testid="saved-presets">
    <summary className="cursor-pointer text-xs font-semibold">Saved presets · Free</summary>
    <fieldset disabled={busy} className="space-y-2 mt-3 min-w-0">
      <label className="block text-xs">Preset name<input aria-label="Preset name" value={name} onChange={e => setName(e.target.value)} maxLength={60} placeholder="e.g. My podcast export" className="mt-1 w-full studio-control rounded-lg p-2" /></label>
      <button type="button" onClick={save} className="studio-control rounded-lg px-3 py-2 text-xs cursor-pointer">Save current settings</button>
      {available.length > 0 && <>
        <select aria-label="Saved preset" value={selected} onChange={e => setSelected(e.target.value)} className="w-full studio-control rounded-lg p-2 text-xs"><option value="">Choose a preset</option>{available.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <div className="flex gap-2"><button type="button" disabled={!selected} onClick={apply} className="studio-control rounded-lg px-3 py-2 text-xs cursor-pointer disabled:opacity-40">Apply preset</button><button type="button" disabled={!selected} onClick={() => { if (persist(presets.filter(p => p.id !== selected))) { setSelected(''); setNotice('Preset deleted.'); } }} className="studio-control rounded-lg px-3 py-2 text-xs cursor-pointer disabled:opacity-40">Delete</button></div>
      </>}
      <p role="status" className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{notice || 'Settings only. Videos, logos, and audio files are not stored.'}</p>
    </fieldset>
  </details>;
};
