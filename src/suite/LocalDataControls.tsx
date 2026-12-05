import { useEffect, useRef, useState } from 'react';
import { exportToolLibrary, importToolLibrary, useToolLibrary } from './useToolLibrary';
import { downloadBlob } from './suiteUtils';
export function LocalDataControls() {
  const {favorites,recent,clearFavorites,clearRecent,storageError}=useToolLibrary();
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const [message,setMessage]=useState('');const input=useRef<HTMLInputElement>(null);
  return <section className="apple-card rounded-2xl p-6 space-y-4" aria-labelledby="local-data-heading">
    <h2 id="local-data-heading" className="text-xl font-semibold">Your saved shortcuts</h2>
    <p className="text-sm" style={{color:'var(--text-secondary)'}}>Saved tool names stay in this browser. Export a backup to take them to another device. The backup includes tool IDs only; it does not contain your files, drafts, or history.</p>
    <fieldset disabled={!ready} className="border-0 p-0 m-0 min-w-0">
    <div className="flex flex-wrap gap-3"><button className="discovery-filter" onClick={()=>downloadBlob(new Blob([exportToolLibrary()],{type:'application/json'}),'busybee-saved-tools.json',false)}>Export saved tools</button><button className="discovery-filter" onClick={()=>input.current?.click()}>Import saved tools</button>
      <button className="discovery-filter" disabled={!favorites.length} onClick={()=>{if(clearFavorites())setMessage('Saved tool shortcuts cleared.');}}>Clear saved tools ({favorites.length})</button><button className="discovery-filter" disabled={!recent.length} onClick={()=>{if(clearRecent())setMessage('Recent tool history cleared.');}}>Clear recent tools ({recent.length})</button>
      <button className="discovery-filter" onClick={()=>{try{const keys=Object.keys(localStorage).filter(k=>k.startsWith('busybee-form-v1:') || k==='busybee-presets-v1');keys.forEach(k=>localStorage.removeItem(k));setMessage('Saved forms and video presets cleared. Your shortcuts and downloaded files are unchanged.');}catch{setMessage('Could not clear browser storage.');}}}>Clear saved forms and presets</button>
    </div>
    <input ref={input} type="file" accept="application/json,.json" className="sr-only" aria-label="Import saved tools file" onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>65536)throw new Error('Choose a saved-tools file smaller than 64 KB.');setMessage(`${importToolLibrary(await file.text())} saved tools available. Existing shortcuts were kept.`);}catch(error){setMessage(error instanceof Error ? error.message : 'Could not import saved tools.');}}}/>
    </fieldset>
    <p role="status" className="text-sm">{storageError || message}</p>
  </section>;
}
