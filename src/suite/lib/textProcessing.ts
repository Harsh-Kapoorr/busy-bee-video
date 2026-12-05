/** Split by words where possible, then by code point; account for the final counter. */
export function splitThread(
  draft: string,
  limit: number,
  numbering: boolean,
): string[] {
  const blocks = draft
    .split(/\n\s*---\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  let reserve = numbering ? 6 : 0;
  for (;;) {
    const chunks: string[] = [];
    const capacity = Math.max(1, limit - reserve);
    for (const block of blocks) {
      let rest = block;
      while (rest.length > capacity) {
        let end = capacity;
        // Never cut a UTF-16 surrogate pair in half.
        if (/[\uD800-\uDBFF]/.test(rest[end - 1]!)) end--;
        const whitespace = rest.slice(0, end).search(/\s+\S*$/);
        if (whitespace > end / 2) end = whitespace;
        chunks.push(rest.slice(0, end).trimEnd());
        rest = rest.slice(end).trimStart();
      }
      if (rest) chunks.push(rest);
    }
    const suffix = numbering
      ? `\n\n${chunks.length}/${chunks.length}`.length
      : 0;
    if (suffix > reserve) {
      reserve = suffix;
      continue;
    }
    return chunks.map((text, i) =>
      numbering ? `${text}\n\n${i + 1}/${chunks.length}` : text,
    );
  }
}

/** Wrap to measured PDF width, including long words/URLs, without discarding text. */
export function wrapText(
  text: string,
  maxWidth: number,
  measure: (s: string) => number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const char of text) {
    if (line && measure(line + char) > maxWidth) {
      const space = line.lastIndexOf(" ");
      if (space > 0) {
        lines.push(line.slice(0, space));
        line = line.slice(space + 1);
      } else {
        lines.push(line);
        line = "";
      }
    }
    line += char;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}
