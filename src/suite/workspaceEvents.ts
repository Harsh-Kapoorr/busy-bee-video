export const RESULT_EVENT = 'busybee:tool-result';
export type ToolResult = {kind:'download';blob:Blob;filename:string} | {kind:'copy'};
export function reportToolResult(detail: ToolResult) { window.dispatchEvent(new CustomEvent(RESULT_EVENT,{detail})); }

export const INPUT_CHANGED_EVENT = 'busybee:tool-input-changed';
