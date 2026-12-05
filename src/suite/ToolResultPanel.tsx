import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getAllUnifiedTools } from '@/data/industry-pillars';
import { RESULT_EVENT, INPUT_CHANGED_EVENT, type ToolResult } from './workspaceEvents';
import { downloadBlob, formatBytes, getBasePath } from './suiteUtils';
import { getFileActions } from './DropAnythingRouter';
import { navigateWithFile } from './fileHandoff';
export function ToolResultPanel({ toolId, onReset }: {toolId:string;onReset:()=>void}) {
  const [result,setResult]=useState<ToolResult|null>(null);
  const [preview,setPreview]=useState(''); const [message,setMessage]=useState('');
  useEffect(()=>{ const update=(event:Event)=>{setResult((event as CustomEvent<ToolResult>).detail);setMessage('');};const clear=()=>setResult(null);window.addEventListener(RESULT_EVENT,update);window.addEventListener(INPUT_CHANGED_EVENT,clear);return()=>{window.removeEventListener(RESULT_EVENT,update);window.removeEventListener(INPUT_CHANGED_EVENT,clear);}; },[]);
  useEffect(()=>{ if(result?.kind!=='download') {setPreview('');return;}
    const url=URL.createObjectURL(result.blob);setPreview(url);return()=>URL.revokeObjectURL(url);
  },[result]);
  if(!result) return null;
  const artifact=result.kind==='download' ? result : null;
  const file=artifact ? new File([artifact.blob],artifact.filename,{type:artifact.blob.type}) : null;
  const compatible=file ? getFileActions(file)?.ids || [] : [];
  const next=getAllUnifiedTools(getBasePath()).filter(t=>t.id!==toolId && compatible.includes(t.id)).slice(0,3);
  return <section aria-label="Your result" className="tool-result-panel space-y-4" data-testid="suite-result-panel">
    <div className="flex items-start gap-3"><CheckCircle2 size={22}/><div><h2 className="text-lg font-semibold">{artifact ? 'Your file is ready' : 'Copied to clipboard'}</h2><p className="text-sm break-all">{artifact ? `${artifact.filename} · ${formatBytes(artifact.blob.size)}` : 'Paste the result into your preferred app.'}</p></div></div>
    {artifact && preview && (artifact.blob.type.startsWith('image/') ? <img className="result-preview" src={preview} alt="Exported result preview"/> : artifact.blob.type.startsWith('audio/') ? <audio controls src={preview} className="w-full"/> : artifact.blob.type.startsWith('video/') ? <video controls src={preview} className="result-preview"/> : null)}
    <div className="flex flex-wrap gap-2">{artifact && <button className="directory-primary-link" onClick={()=>downloadBlob(artifact.blob,artifact.filename,false)}>Download again</button>}<button className="discovery-filter" onClick={onReset}>Start another task</button></div>
    {next.length>0 && <div><h3 className="font-semibold text-sm mb-2">Keep going with this file</h3><div className="flex flex-wrap gap-2">{next.map(t=><button className="discovery-filter" key={t.id} onClick={async()=>{try{await navigateWithFile(file!,t.href);}catch{setMessage('Could not pass this file to the next tool. Download it, then choose it in that tool.');}}}>{t.shortName}<ArrowRight size={14}/></button>)}</div></div>}
    <p className="text-sm">{message || (artifact ? 'Download started. If your browser blocked it, use Download again. Your original file is unchanged.' : 'Your input stays in the tool above.')}</p>
  </section>;
}
