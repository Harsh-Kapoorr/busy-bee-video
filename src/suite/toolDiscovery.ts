import type { UnifiedPillarTool } from "@/data/industry-pillars";
export const COMMON_TASKS = [
  "Compress",
  "Convert",
  "Edit",
  "Create",
  "Calculate",
  "Clean data",
  "Writing",
] as const;
export type CommonTask = (typeof COMMON_TASKS)[number];
export const FEATURED_IDS = ['compress-image', 'merge-pdf', 'compress', 'audio-trimmer', 'screenshot-studio', 'thread-splitter', 'json-formatter', 'csv-cleaner', 'invoice-pdf-generator', 'qr-code-generator'];
export const COLLECTIONS = [
  { id: 'freelancer', name: 'The freelancer toolkit', description: 'Price your work. Send the proposal. Get paid.', label: 'For your working day', ids: ['freelance-rate-calculator', 'proposal-pdf-generator', 'invoice-pdf-generator', 'profit-margin-markup-calculator'] },
  { id: 'creator', name: 'Make something worth sharing', description: 'From the first frame to your next great post.', label: 'For content creators', ids: ['resize-crop', 'viral-post-studio', 'youtube-thumbnail-preview', 'thread-splitter', 'audiogram-maker'] },
  { id: 'files', name: 'Get your files in order', description: 'Smaller files, cleaner data, fewer loose ends.', label: 'For everyday admin', ids: ['compress-image', 'compress-pdf', 'merge-pdf', 'csv-cleaner', 'strip-image-exif'] },
];

// Rotate through categories so the larger video catalog never dominates discovery.
export function balancedTools(tools: UnifiedPillarTool[]): UnifiedPillarTool[] {
  const buckets = new Map<string, UnifiedPillarTool[]>();
  for (const tool of tools) buckets.set(tool.pillar, [...(buckets.get(tool.pillar) || []), tool]);
  const result: UnifiedPillarTool[] = [];
  for (let i = 0; result.length < tools.length; i++)
    for (const bucket of buckets.values()) if (bucket[i]) result.push(bucket[i]!);
  return result;
}
export function matchesTool(tool: UnifiedPillarTool, query: string): boolean {
  const haystack =
    `${tool.name} ${tool.description} ${tool.group} ${tool.keywords.join(" ")}`.toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
export function toolHasTask(tool: UnifiedPillarTool, task: string): boolean {
  const name = `${tool.name} ${tool.id}`.toLowerCase();
  switch (task) {
    case "Compress":
      return /compress/.test(name);
    case "Convert":
      return /convert|to-|to |extract|encoder|formatter/.test(name);
    case "Edit":
      return /trim|crop|resize|rotate|blur|redact|watermark|merge|split|mute|speed|filter|fade|reorder|volume|audio|border|vignette/.test(
        name,
      );
    case "Create":
      return /maker|generator|studio|builder|favicon|gif|image-to-video/.test(
        name,
      );
    case "Calculate":
      return (
        tool.pillar === "finance-biz" && /calculator|rate|take-home/.test(name)
      );
    case "Clean data":
      return /clean|strip|metadata|format|diff|json|csv|yaml|hash/.test(name);
    case "Writing":
      return /thread|markdown|text-diff/.test(name);
    default:
      return true;
  }
}
