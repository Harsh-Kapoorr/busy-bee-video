// Run untrusted patterns off the UI thread. The caller terminates this worker on timeout.
self.onmessage = (event: MessageEvent<{ pattern: string; flags: string; sample: string }>) => {
  try {
    const { pattern, flags, sample } = event.data;
    const re = new RegExp(pattern, flags.includes('g') ? flags : `${flags}g`);
    const matches: Array<{ full: string; index: number; groups: string[] }> = [];
    let match: RegExpExecArray | null;
    while (matches.length < 500 && (match = re.exec(sample)) !== null) {
      matches.push({ full: match[0], index: match.index, groups: match.slice(1) });
      if (!match[0].length) {
        const code = sample.codePointAt(re.lastIndex);
        re.lastIndex += flags.includes('u') && code !== undefined && code > 0xffff ? 2 : 1;
      }
    }
    self.postMessage({ matches, error: null });
  } catch (error) {
    self.postMessage({ matches: [], error: error instanceof Error ? error.message : 'Invalid pattern' });
  }
};
