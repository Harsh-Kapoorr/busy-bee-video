import React, { useState } from 'react';
import { useStudioStore } from '@/store/studioStore';
import { privacyRegions } from '@/engine/privacy-regions';
import type { PrivacyRegion } from '@/engine/types';

export const PrivacyRegionControls: React.FC = () => {
  const options = useStudioStore(s => s.blurVideo);
  const update = useStudioStore(s => s.updateBlurVideo);
  const time = useStudioStore(s => s.currentTime);
  const duration = useStudioStore(s => s.probe?.duration ?? 0);
  const [selected, setSelected] = useState(0);
  const regions = privacyRegions(options);
  const index = Math.min(selected, regions.length - 1);
  const region = regions[index]!;
  const patch = (p: Partial<PrivacyRegion>) => {
    if (index === 0) update(p);
    else update({ regions: (options.regions ?? []).map((r, i) => i === index - 1 ? { ...r, ...p } : r) });
  };
  const saveKeyframe = () => {
    const keyframe = { time: Math.round(time * 1000) / 1000, xPercent: region.xPercent, yPercent: region.yPercent, widthPercent: region.widthPercent, heightPercent: region.heightPercent };
    patch({ keyframes: [...(region.keyframes ?? []).filter(k => Math.abs(k.time - keyframe.time) > 0.01), keyframe].sort((a, b) => a.time - b.time) });
  };
  return <div className="space-y-3">
    <div className="flex gap-2">
      <select aria-label="Privacy region" value={index} onChange={e => setSelected(Number(e.target.value))} className="flex-1 min-w-0 studio-control rounded-lg p-2 text-xs">{regions.map((_, i) => <option key={i} value={i}>Region {i + 1}</option>)}</select>
      <button type="button" disabled={regions.length >= 12} className="studio-control rounded-lg p-2 text-xs disabled:opacity-40" onClick={() => { update({ regions: [...(options.regions ?? []), { xPercent: 10, yPercent: 10, widthPercent: 25, heightPercent: 25, strength: 18, mode: 'solid' }] }); setSelected(regions.length); }}>Add region</button>
      {index > 0 && <button type="button" className="studio-control rounded-lg p-2 text-xs" onClick={() => { update({ regions: options.regions?.filter((_, i) => i !== index - 1) }); setSelected(0); }}>Remove</button>}
    </div>
    <label className="block text-xs">Conceal with<select aria-label="Privacy mask style" value={region.mode ?? 'blur'} onChange={e => patch({ mode: e.target.value as PrivacyRegion['mode'] })} className="block w-full mt-1 studio-control rounded-lg p-2"><option value="blur">Blur</option><option value="pixelate">Pixelate</option><option value="solid">Opaque black cover</option></select></label>
    {([
      ['Horizontal position', 'xPercent', 0, 99], ['Vertical position', 'yPercent', 0, 99],
      ['Box width', 'widthPercent', 1, 100], ['Box height', 'heightPercent', 1, 100], ['Strength', 'strength', 4, 48],
    ] as const).map(([label, key, min, max]) => <label key={key} className="block text-xs">{label}: {region[key]}{key === 'strength' ? 'px' : '%'}<input aria-label={label} type="range" min={min} max={max} value={region[key]} onChange={e => patch({ [key]: Number(e.target.value) })} className="w-full studio-range" /></label>)}
    <div className="grid grid-cols-2 gap-2">
      <label className="block text-xs">Start (s)<input aria-label="Mask start" type="number" min={0} max={duration || undefined} step={0.1} value={region.startSec ?? 0} onChange={e => patch({ startSec: Math.max(0, Number(e.target.value) || 0) })} className="w-full mt-1 studio-control rounded-lg p-2" /></label>
      <label className="block text-xs">End (s)<input aria-label="Mask end" type="number" min={0} max={duration || undefined} step={0.1} value={region.endSec ?? ''} placeholder="Full clip" onChange={e => patch({ endSec: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0) })} className="w-full mt-1 studio-control rounded-lg p-2" /></label>
    </div>
    <button type="button" onClick={saveKeyframe} className="w-full studio-control rounded-lg p-2 text-xs">Save position at {time.toFixed(2)}s</button>
    {(region.keyframes?.length ?? 0) > 0 && <div className="space-y-1 text-xs">
      <p>{region.keyframes!.length} position keyframes · movement interpolates between them</p>
      <div className="flex gap-1 flex-wrap">{region.keyframes!.map(k => <button key={k.time} type="button" title="Remove keyframe" onClick={() => patch({ keyframes: region.keyframes!.filter(f => f.time !== k.time) })} className="studio-control rounded px-2 py-1">{k.time.toFixed(2)}s ×</button>)}</div>
      <button type="button" onClick={() => patch({ keyframes: [] })} className="underline">Clear movement keyframes</button>
    </div>}
    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Manual masks do not automatically track people. Use keyframes to follow movement and review the entire export. Prefer opaque cover for sensitive text.</p>
  </div>;
};
