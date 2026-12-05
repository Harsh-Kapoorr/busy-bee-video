import { useEffect, useState, type RefObject } from 'react';
const PREFIX='busybee-form-v1:';
type Field={key:string;type:string;value:string;checked?:boolean};
interface Snapshot {version:1;time:number;fields:Field[];includesText:boolean;}
function controls(root:HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select')).filter(e=>!['file','password','hidden'].includes(e.type) && !('readOnly' in e && e.readOnly));
}
function keyFor(e:HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement,index:number) { return `${e.tagName}:${e.type}:${e.getAttribute('aria-label') || e.name || index}`; }
function read(toolId:string):Snapshot|null {
  try { const text=localStorage.getItem(PREFIX+toolId); if(!text || text.length>1_000_000) return null;
    const s=JSON.parse(text) as Snapshot;
    if(s.version!==1 || !Number.isFinite(s.time) || !Array.isArray(s.fields) || s.fields.length>200 || s.fields.some(f=>!f || typeof f.key!=='string' || typeof f.value!=='string' || f.value.length>100_000)) return null;
    return s;
  } catch{return null;}
}
export function LocalFormSettings({root,toolId}:{root:RefObject<HTMLDivElement|null>;toolId:string}) {
  const [saved,setSaved]=useState<Snapshot|null>(null);const [includeText,setIncludeText]=useState(false);const [notice,setNotice]=useState('');
  useEffect(()=>setSaved(read(toolId)),[toolId]);
  function save() {
    if(!root.current) return;
    const fields=controls(root.current).map((e,i)=>({key:keyFor(e,i),type:e.type,value:e.value,checked:'checked' in e ? e.checked : undefined})).filter(f=>includeText || !['text','textarea','email','url','tel','search'].includes(f.type));
    if(fields.length>200 || fields.some(f=>f.value.length>100_000)) {setNotice('This form is too large to save locally. Download or copy your result instead.');return;}
    const snapshot:Snapshot={version:1,time:Date.now(),fields,includesText:includeText};
    try {const serialized=JSON.stringify(snapshot);if(serialized.length>1_000_000) throw new Error();localStorage.setItem(PREFIX+toolId,serialized);setSaved(snapshot);setNotice('Saved on this device. Files and artwork are not saved.');}
    catch{setNotice('Browser storage is unavailable or full. Your current input is still in the tool.');}
  }
  function restore() {
    if(!root.current || !saved) return;
    const fields=controls(root.current);
    let restored=0;
    fields.forEach((e,i)=>{
      const value=saved.fields.find(f=>f.key===keyFor(e,i) && f.type===e.type);if(!value) return;
      if(e instanceof HTMLInputElement && ['checkbox','radio'].includes(e.type)) {if(e.checked!==value.checked)e.click();}
      else {
        const prototype=e instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : e instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(prototype,'value')!.set!.call(e,value.value);
        e.dispatchEvent(new Event(e instanceof HTMLSelectElement ? 'change' : 'input',{bubbles:true}));
      }
      restored++;
    });
    setNotice(`${restored} saved controls restored. Reattach files and check the settings before exporting.`);
  }
  return <details className="local-form-settings studio-panel rounded-2xl p-4">
    <summary className="font-semibold text-sm cursor-pointer">Save settings on this device</summary>
    <div className="space-y-3 mt-3"><p className="text-sm" style={{color:'var(--text-secondary)'}}>Optional. Nothing is saved until you choose Save. Values may contain private details; browser storage is not an encrypted vault. Files, artwork, drawn signatures, and added rows are not saved. Restore applies to controls currently visible in the tool.</p>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeText} onChange={e=>setIncludeText(e.target.checked)}/>Include text fields and drafts</label>
      <div className="flex flex-wrap gap-2"><button type="button" className="discovery-filter" onClick={save}>Save this form</button>{saved && <><button type="button" className="discovery-filter" onClick={restore}>Restore saved form</button><button type="button" className="discovery-filter" onClick={()=>{try{localStorage.removeItem(PREFIX+toolId);setSaved(null);setNotice('Saved form deleted.');}catch{setNotice('Could not clear browser storage.');}}}>Delete saved form</button></>}</div>
      {saved && <p className="text-xs" style={{color:'var(--text-secondary)'}}>Saved {new Date(saved.time).toLocaleString()}{saved.includesText ? ' · Includes text fields' : ' · Text fields excluded'}</p>}<p role="status" className="text-sm">{notice}</p>
    </div>
  </details>;
}
