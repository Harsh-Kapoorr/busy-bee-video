import { useEffect, useState } from 'react';
import { getAllUnifiedTools } from '@/data/industry-pillars';
const KEY = 'busybee-tool-library';
const IDs = new Set(getAllUnifiedTools('').map(t=>t.id));
interface Library { favorites:string[]; recent:string[]; }
const empty: Library = {favorites:[],recent:[]};
export function validToolIds(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string=>typeof id==='string' && IDs.has(id)))].slice(0,IDs.size) : [];
}
function read(): Library {
  try { const value: unknown = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (!value || typeof value!=='object') return empty;
    const v = value as Record<string,unknown>;
    return {favorites:validToolIds(v.favorites),recent:validToolIds(v.recent).slice(0,8)};
  } catch { return empty; }
}
function write(value: Library): boolean {
  try { localStorage.setItem(KEY,JSON.stringify(value)); window.dispatchEvent(new Event('busybee-library')); return true; }
  catch { return false; }
}
export function exportToolLibrary(): string { return JSON.stringify({format:'busybee-saved-tools',version:1,favorites:read().favorites},null,2); }
export function importToolLibrary(text: string): number {
  if (text.length > 65536) throw new Error('Choose a saved-tools file smaller than 64 KB.');
  let value: unknown; try { value=JSON.parse(text); } catch { throw new Error('This is not a valid saved-tools JSON file.'); }
  if (!value || typeof value!=='object') throw new Error('Choose a Busy Bee saved-tools export.');
  const v=value as Record<string,unknown>;
  if (v.format!=='busybee-saved-tools' || v.version!==1 || !Array.isArray(v.favorites)) throw new Error('Choose a Busy Bee saved-tools export.');
  const favorites=validToolIds([...read().favorites,...validToolIds(v.favorites)]);
  if (!write({...read(),favorites})) throw new Error('Browser storage is unavailable or full. Your saved-tools file has not been changed.');
  return favorites.length;
}
export function recordRecentTool(id:string) { if (IDs.has(id)) { const value=read(); write({...value,recent:[id,...value.recent.filter(x=>x!==id)].slice(0,8)}); } }
export function useToolLibrary() {
  const [library,setLibrary]=useState<Library>(empty);
  const [storageError,setStorageError]=useState('');
  useEffect(()=>{ const sync=()=>setLibrary(read()); sync(); window.addEventListener('busybee-library',sync); window.addEventListener('storage',sync); return()=>{window.removeEventListener('busybee-library',sync);window.removeEventListener('storage',sync);}; },[]);
  function persist(value:Library) {
    const ok=write(value); setStorageError(ok ? '' : 'Browser storage is unavailable or full. These shortcuts could not be saved.');
    if(ok) setLibrary(value); return ok;
  }
  return {...library,storageError,
    toggleFavorite(id:string) { if(!IDs.has(id)) return false; const value=read(); return persist({...value,favorites:value.favorites.includes(id) ? value.favorites.filter(x=>x!==id) : [...value.favorites,id]}); },
    clearFavorites() { return persist({...read(),favorites:[]}); }, clearRecent() { return persist({...read(),recent:[]}); },
  };
}
