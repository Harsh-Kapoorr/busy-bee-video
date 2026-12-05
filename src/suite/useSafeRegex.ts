import { useEffect, useState } from 'react';
interface Result { matches: Array<{ full: string; index: number; groups: string[] }>; error: string | null; }
export function useSafeRegex(pattern: string, flags: string, sample: string): Result {
  const [result, setResult] = useState<Result>({ matches: [], error: null });
  useEffect(() => {
    if (pattern.length > 2000 || sample.length > 200000) {
      setResult({ matches: [], error: 'Use a pattern under 2,000 characters and sample text under 200,000 characters.' });
      return;
    }
    let worker: Worker;
    try { worker = new Worker(new URL('./lib/regexWorker.ts', import.meta.url), { type: 'module' }); }
    catch { setResult({ matches: [], error: 'Safe regex evaluation is unavailable in this browser.' }); return; }
    setResult({ matches: [], error: null });
    const timeout = setTimeout(() => {
      worker.terminate();
      setResult({ matches: [], error: 'This pattern took too long and was stopped. Simplify it or use a smaller sample.' });
    }, 1000);
    worker.onmessage = (event: MessageEvent<Result>) => {
      clearTimeout(timeout); worker.terminate(); setResult(event.data);
    };
    worker.onerror = () => {
      clearTimeout(timeout); worker.terminate(); setResult({ matches: [], error: 'Could not evaluate this pattern safely.' });
    };
    worker.postMessage({ pattern, flags, sample });
    return () => { clearTimeout(timeout); worker.terminate(); };
  }, [pattern, flags, sample]);
  return result;
}
