import React, { useEffect, useState } from 'react';
import { Bot, Copy, Check, Play, ShieldCheck, Terminal, Lock } from 'lucide-react';
import {
  AGENT_TOOL_SCHEMAS,
  getAgentAuditLog,
  initBusyBeeAgentBridge,
  invokeAgentTool,
  subscribeAgentAudit,
  type AgentAuditEntry,
} from './agentRuntime';
import { copyText, getBasePath } from '@/suite/suiteUtils';

export const AgentPlaygroundPage: React.FC = () => {
  const base = getBasePath();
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

  const mcpSnippet = `{
  "mcpServers": {
    "busybee": {
      "command": "node",
      "args": [
        "/path/to/busy-bee-video/mcp/busybee-mcp.mjs",
        "--allow-dir",
        "~/Downloads"
      ]
    }
  }
}`;

  const handleSelect = (name: string) => {
    setSelectedTool(name);
    const schema = AGENT_TOOL_SCHEMAS.find((t) => t.name === name);
    if (schema) {
      setInputJson(JSON.stringify(schema.sampleInput, null, 2));
      setOutputJson('');
    }
  };

  const handleRun = async () => {
    try {
      const parsed = JSON.parse(inputJson);
      const res = await invokeAgentTool(selectedTool, parsed, 'playground');
      setOutputJson(JSON.stringify(res, null, 2));
    } catch (e) {
      setOutputJson(`Error: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-8">
      <section className="space-y-2 max-w-3xl">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider font-semibold text-emerald-600 dark:text-emerald-400">
          <Bot className="w-3.5 h-3.5" />
          <span>WebMCP · Local MCP Server · /llms.txt</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif-editorial tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Secure Agentic Access to Busy Bee
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Let Claude Desktop, Cursor, Windsurf, Gemini CLI, and browser AI agents call Busy Bee tools directly on your device — with strict folder sandboxing, zero cloud relays, and 0 bytes uploaded.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="apple-card rounded-2xl p-4 space-y-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <div className="font-semibold text-sm">Zero Cloud Keys or Uploads</div>
          <p className="opacity-75 leading-relaxed">
            Both WebMCP and local MCP execute strictly on your machine. Nothing ever hits a third-party server.
          </p>
        </div>
        <div className="apple-card rounded-2xl p-4 space-y-1.5">
          <Lock className="w-4 h-4 text-blue-500" />
          <div className="font-semibold text-sm">Strict --allow-dir Sandbox</div>
          <p className="opacity-75 leading-relaxed">
            File operations (like PDF merge) refuse any path outside the folders you explicitly pass via <code>--allow-dir</code>.
          </p>
        </div>
        <div className="apple-card rounded-2xl p-4 space-y-1.5">
          <Terminal className="w-4 h-4 text-amber-500" />
          <div className="font-semibold text-sm">Browser Bridge Active</div>
          <p className="opacity-75 leading-relaxed">
            <code>window.busyBee</code> exposes {AGENT_TOOL_SCHEMAS.length} typed schemas right now (WebMCP native: <b>{webMcp ? 'Yes' : 'Fallback Ready'}</b>).
          </p>
        </div>
      </section>

      <section className="apple-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">1. Connect Claude Desktop / Cursor / Windsurf / Gemini CLI</h2>
          <button
            type="button"
            onClick={async () => { await copyText(mcpSnippet); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold studio-control cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Config' : 'Copy MCP JSON'}
          </button>
        </div>
        <pre className="p-4 rounded-2xl studio-control font-mono-tabular text-xs overflow-x-auto">{mcpSnippet}</pre>
        <div className="flex flex-wrap gap-2 text-xs">
          <a href={`${base}/llms.txt`} className="px-3.5 py-2 rounded-xl studio-control font-semibold">View /llms.txt →</a>
          <a href={`${base}/agent-tools.json`} className="px-3.5 py-2 rounded-xl studio-control font-semibold">View /agent-tools.json →</a>
        </div>
      </section>

      <section className="apple-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">2. Live Browser Agent Tool Tester</h2>
          <button
            type="button"
            onClick={handleRun}
            className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }}
          >
            <Play className="w-3.5 h-3.5" /> Invoke Tool Locally
          </button>
        </div>
        <select value={selectedTool} onChange={(e) => handleSelect(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold studio-control">
          {AGENT_TOOL_SCHEMAS.map((t) => (
            <option key={t.name} value={t.name}>{t.name} — {t.title} (readOnly)</option>
          ))}
        </select>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
          <textarea value={inputJson} onChange={(e) => setInputJson(e.target.value)} rows={8} className="w-full p-3.5 rounded-2xl font-mono-tabular studio-control" />
          <pre className="p-3.5 rounded-2xl font-mono-tabular studio-panel overflow-x-auto min-h-[180px]">{outputJson || '// Click "Invoke Tool Locally" to test execution'}</pre>
        </div>
      </section>

      <section className="apple-card rounded-3xl p-5 sm:p-6 space-y-3 text-xs">
        <h2 className="text-base font-semibold">3. Live Local Audit Log ({audit.length} calls)</h2>
        {audit.length === 0 ? (
          <div className="opacity-70">Run any tool above to inspect verified 0-byte-upload execution logs.</div>
        ) : (
          <div className="space-y-1.5">
            {audit.map((a) => (
              <div key={a.id} className="p-3 rounded-xl studio-control flex items-center justify-between gap-2">
                <span className="font-mono-tabular font-semibold">{a.tool}</span>
                <span className="opacity-75 truncate">{a.summary}</span>
                <span className="font-mono-tabular text-emerald-600 shrink-0">{a.durationMs}ms · 0B uploaded</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
