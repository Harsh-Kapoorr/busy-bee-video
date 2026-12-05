import { useEffect, useRef, useState } from 'react';
import { INDUSTRY_PILLARS, type IndustryPillarId } from '@/data/industry-pillars';
import { COLLECTIONS, COMMON_TASKS } from './toolDiscovery';
export interface DirectoryState { query: string; pillar: string; task: string; view: string; collection: string; group: string; sort: string; layout: string; }
const defaults: DirectoryState = { query:'', pillar:'all', task:'', view:'all', collection:'', group:'', sort:'recommended', layout:'grid' };
function read(initialPillar?: IndustryPillarId): DirectoryState {
  const p = new URLSearchParams(location.search);
  const allowed = (name: string, values: readonly string[], fallback: string) => values.includes(p.get(name) || '') ? p.get(name)! : fallback;
  return { query:(p.get('q') || '').slice(0, 200), pillar:initialPillar || allowed('category', INDUSTRY_PILLARS.map(p => p.id), 'all'), task:allowed('task', COMMON_TASKS, ''), view:allowed('view',['favorites','recent'],'all'), collection:allowed('collection',COLLECTIONS.map(c=>c.id),''), group:(p.get('group') || '').slice(0, 80), sort:allowed('sort',['az'],'recommended'), layout:allowed('layout',['list'],'grid') };
}
export function useDirectoryState(initialPillar?: IndustryPillarId) {
  const [state, setState] = useState<DirectoryState>({ ...defaults, pillar:initialPillar || 'all' });
  const current = useRef(state);
  useEffect(() => {
    const restore = () => { current.current = read(initialPillar); setState(current.current); };
    restore(); window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [initialPillar]);
  function update(patch: Partial<DirectoryState>, replace = false) {
    const next = { ...current.current, ...patch }; current.current = next; setState(next);
    const url = new URL(location.href);
    for (const [key, parameter] of Object.entries({ query:'q', pillar:'category', task:'task', view:'view', collection:'collection', group:'group', sort:'sort', layout:'layout' })) {
      const k = key as keyof DirectoryState;
      if (next[k] && next[k] !== defaults[k] && !(k === 'pillar' && initialPillar)) url.searchParams.set(parameter,next[k]);
      else url.searchParams.delete(parameter);
    }
    if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null,'',url);
  }
  return { ...state, update };
}
