import React, { useEffect, useState } from 'react';
import { Bot, X, Copy, Check, Play, ShieldCheck, Terminal } from 'lucide-react';
import {
  AGENT_TOOL_SCHEMAS,
  getAgentAuditLog,
  initBusyBeeAgentBridge,
  invokeAgentTool,
  subscribeAgentAudit,
  type AgentAuditEntry,
} from './agentRuntime';
import { copyText, getBasePath } from '@/suite/suiteUtils';

interface AgentAccessModalProps {
  open: boolean;
  onClose: () => void;
}

export const AgentAccessModal: React.FC<AgentAccessModalProps> = ({ open, onClose }) => {
  const base = getBasePath();
  const [tab, setTab] = useState<'mcp' | 'playground' | 'audit'>('mcp');
  const [selectedTool, setSelectedTool] = useState(AGENT_TOOL_SCHEMAS[0]!.name);
  const [inputJson, setInputJson] = useState(JSON.stringify(AGENT_TOOL_SCHEMAS[0]!.sampleInput, null, 2));
  const [outputJson, setOutputJson] = useState('');
  const [copied, setCopied] = useState(false);
  const [webMcp, setWebMcp] = useState(false);
  const [audit, setAudit] = useState<AgentAuditEntry[]>([]);

  useEffect(() => {
    const status = initBusyBeeAgentBridge();
    setWebMcp(status.webMcpSupported);
    setAudit(getAgentAuditLog());
    return subscribeAgentAudit(() => setAudit(getAgentAuditLog()));
  }, []);

  if (!open) return null;

  const mcpConfig = `{
  "mcpServers": {
    "busybee": {
      "command": "node",
      "args": ["/path/to/busy-bee-video/mcp/busybee-mcp.mjs", "--allow-dir", "~/Downloads"]
    }
  }
}`;

  const handleSelectTool = (name: string) => {
    setSelectedTool(name);
    const schema = AGENT_TOOL_SCHEMAS.find((t) => t.name === name);
    if (schema) {
      setInputJson(JSON.stringify(schema.sampleInput, null, 2));
      setOutputJson('');
    }
  };

  const runLiveTest = async () => {
    try {
      const parsed = JSON.parse(inputJson);
      const res = await invokeAgentTool(selectedTool, parsed, 'playground');
      setOutputJson(JSON.stringify(res, null, 2));
    } catch (e) {
      setOutputJson(`Error: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4"
        style={{ backgroundColor: 'var(--bg-panel)', color: 'var(--text-primary)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider font-semibold text-emerald-600 dark:text-emerald-400">
              <Bot className="w-3.5 h-3.5" />
              <span>Agentic Access · 100% Local · Zero Cloud Keys</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight">Connect AI Agents to Busy Bee</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="w-8 h-8 rounded-full studio-control inline-flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {([
            ['mcp', '1. Claude / Cursor MCP'],
            ['playground', '2. Live WebMCP Tester'],
            ['audit', `3. Security Audit (${audit.length})`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="px-3.5 py-1.5 rounded-full font-semibold cursor-pointer"
              style={tab === id ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)', color: 'var(--text-secondary)' }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'mcp' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-2xl p-3.5 studio-control flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  Browser Bridge: <b>window.busyBee</b> active ({AGENT_TOOL_SCHEMAS.length} schemas) · WebMCP:{' '}
                  <b>{webMcp ? 'Native Supported' : 'Ready (Fallback API Active)'}</b>
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold inline-flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5" />Local MCP Config (Claude Desktop, Cursor, Windsurf, Gemini CLI)</span>
                <button
                  type="button"
                  onClick={async () => { await copyText(mcpConfig); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg studio-control font-semibold cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied' : 'Copy JSON'}
                </button>
              </div>
              <pre className="p-3.5 rounded-2xl studio-control font-mono-tabular text-[11px] overflow-x-auto">{mcpConfig}</pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <a href={`${base}/llms.txt`} target="_blank" rel="noreferrer" className="p-3 rounded-xl studio-control flex items-center justify-between hover:opacity-85">
                <span className="font-semibold">/llms.txt</span>
                <span className="opacity-70">AI Crawler Index →</span>
              </a>
              <a href={`${base}/agent-tools.json`} target="_blank" rel="noreferrer" className="p-3 rounded-xl studio-control flex items-center justify-between hover:opacity-85">
                <span className="font-semibold">/agent-tools.json</span>
                <span className="opacity-70">JSON Tool Manifest →</span>
              </a>
            </div>
          </div>
        )}

        {tab === 'playground' && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              <select value={selectedTool} onChange={(e) => handleSelectTool(e.target.value)} className="flex-1 px-3 py-2 rounded-xl studio-control font-semibold">
                {AGENT_TOOL_SCHEMAS.map((t) => (
                  <option key={t.name} value={t.name}>{t.name} — {t.title}</option>
                ))}
              </select>
              <button type="button" onClick={runLiveTest} className="px-4 py-2 rounded-xl font-semibold inline-flex items-center gap-1.5 cursor-pointer" style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
                <Play className="w-3.5 h-3.5" /> Run Locally
              </button>
            </div>
            <textarea value={inputJson} onChange={(e) => setInputJson(e.target.value)} rows={5} className="w-full p-3 rounded-xl font-mono-tabular studio-control" />
            {outputJson && (
              <pre className="p-3 rounded-xl font-mono-tabular text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 overflow-x-auto max-h-48">{outputJson}</pre>
            )}
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-2 text-xs">
            {audit.length === 0 ? (
              <div className="p-6 text-center rounded-2xl studio-control opacity-75">
                No agent calls yet. Run a tool in the Live WebMCP Tester tab to verify 0-byte-upload execution.
              </div>
            ) : (
              audit.map((entry) => (
                <div key={entry.id} className="p-3 rounded-xl studio-control flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono-tabular font-semibold truncate">{entry.tool}</div>
                    <div className="text-[11px] opacity-75">{entry.summary}</div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600">
                    {entry.durationMs}ms · 0B uploaded
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
