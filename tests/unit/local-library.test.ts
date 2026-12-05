import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportToolLibrary, importToolLibrary, validToolIds } from '@/suite/useToolLibrary';
afterEach(()=>vi.unstubAllGlobals());
describe('saved-tool backups',()=>{
  it('keeps known tool IDs only, deduplicates and rejects object payloads',()=>{
    expect(validToolIds(['compress','compress','__proto__','not-a-tool',{},null,'merge-pdf'])).toEqual(['compress','merge-pdf']);
    expect(validToolIds({favorites:['compress']})).toEqual([]);
  });
  it('merges valid backups, preserves history, and exports no history or draft fields',()=>{
    const store=new Map([['busybee-tool-library',JSON.stringify({favorites:['trim'],recent:['compress'],draft:'private'})]]);
    vi.stubGlobal('localStorage',{getItem:(key:string)=>store.get(key),setItem:(key:string,value:string)=>store.set(key,value)});
    vi.stubGlobal('window',{dispatchEvent:vi.fn()});
    expect(importToolLibrary(JSON.stringify({format:'busybee-saved-tools',version:1,favorites:['merge-pdf','trim','unknown']}))).toBe(2);
    expect(JSON.parse(store.get('busybee-tool-library')!)).toEqual({favorites:['trim','merge-pdf'],recent:['compress']});
    expect(JSON.parse(exportToolLibrary())).toEqual({format:'busybee-saved-tools',version:1,favorites:['trim','merge-pdf']});
  });
  it('rejects malformed, oversized and wrong-version backups without writing',()=>{
    const setItem=vi.fn();vi.stubGlobal('localStorage',{getItem:()=>null,setItem});
    for(const value of ['null','[]','{"format":"busybee-saved-tools","version":2,"favorites":[]}', 'x'.repeat(65537)])expect(()=>importToolLibrary(value)).toThrow();
    expect(setItem).not.toHaveBeenCalled();
  });
});
