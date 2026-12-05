import React, {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { INPUT_CHANGED_EVENT } from './workspaceEvents';
import { ToolResultPanel } from './ToolResultPanel';
import { LocalFormSettings } from './LocalFormSettings';
import { ToolErrorBoundary } from './ToolErrorBoundary';
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { type SuiteCategoryId, type SuiteToolId } from "@/data/suite-tools";
import { INDUSTRY_PILLARS, getAllUnifiedTools } from "@/data/industry-pillars";
import { SuiteNav } from "./SuiteNav";
import { recordRecentTool, useToolLibrary } from "./useToolLibrary";
import { useWorkspaceFiles } from "./useWorkspaceFiles";
import { getBasePath } from "./suiteUtils";

const PdfStudioTool = lazy(() =>
  import("./tools/PdfStudioTools").then((m) => ({ default: m.PdfStudioTool })),
);
const ImageStudioTool = lazy(() =>
  import("./tools/ImageStudioTools").then((m) => ({
    default: m.ImageStudioTool,
  })),
);
const FinanceStudioTool = lazy(() =>
  import("./tools/FinanceStudioTools").then((m) => ({
    default: m.FinanceStudioTool,
  })),
);
const GraphicsStudioTool = lazy(() =>
  import("./tools/GraphicsStudioTools").then((m) => ({
    default: m.GraphicsStudioTool,
  })),
);
const AudioWritingTool = lazy(() =>
  import("./tools/AudioWritingTools").then((m) => ({
    default: m.AudioWritingTool,
  })),
);
const DevDataTool = lazy(() =>
  import("./tools/DevDataTools").then((m) => ({ default: m.DevDataTool })),
);

interface SuiteToolShellProps {
  category: SuiteCategoryId;
  toolId: SuiteToolId;
  headline: string;
  subheadline: string;
}

export const SuiteToolShell: React.FC<SuiteToolShellProps> = ({
  category,
  toolId,
  headline,
  subheadline,
}) => {
  const base = getBasePath();
  const workspace = useRef<HTMLDivElement>(null);
  const [interactive,setInteractive] = useState(false);
  useEffect(()=>setInteractive(true),[]);
  const files = useWorkspaceFiles(workspace);
  const { favorites, toggleFavorite, storageError } = useToolLibrary();
  useEffect(() => {
    recordRecentTool(toolId);
  }, [toolId]);
  const allTools = useMemo(() => getAllUnifiedTools(base), [base]);
  const catMeta = INDUSTRY_PILLARS.find(
    (p) => p.id === allTools.find((t) => t.id === toolId)?.pillar,
  )!;
  const [session,setSession] = useState(0);
  const reset = () => { setSession(s=>s+1); files.clearMessages(); };
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const renderTool = () => {
    switch (category) {
      case "pdf":
        return <PdfStudioTool toolId={toolId} />;
      case "image":
        return <ImageStudioTool toolId={toolId} />;
      case "finance":
        return <FinanceStudioTool toolId={toolId} />;
      case "graphics":
        return <GraphicsStudioTool toolId={toolId} />;
      case "audio":
        return <AudioWritingTool toolId={toolId} />;
      case "dev":
        return <DevDataTool toolId={toolId} />;
    }
  };

  return (
    <div
      className="suite-workspace"
      style={{
        backgroundColor: "var(--bg-canvas)",
        color: "var(--text-primary)",
      }}
    >
      <SuiteNav activeCategory={catMeta.id} />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10 flex items-start gap-6">
        {/* Collapsible category sidebar (Desktop) */}
        {sidebarOpen && (
          <aside className="hidden lg:block w-60 shrink-0 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl p-3 studio-panel space-y-4">
            <div className="flex items-center justify-between px-1.5">
              <span className="text-[11px] font-mono-tabular uppercase tracking-wider font-semibold opacity-65">
                Categories
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Collapse sidebar"
                className="p-1 rounded-lg studio-control cursor-pointer"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            </div>

            {INDUSTRY_PILLARS.map((pillar) => {
              const tools = allTools.filter((t) => t.pillar === pillar.id);
              const hasActive = tools.some((t) => t.id === toolId);
              return (
                <details
                  key={pillar.id}
                  open={hasActive}
                  className="group space-y-1"
                >
                  <summary className="flex items-center justify-between px-2 py-1.5 rounded-xl text-xs font-semibold cursor-pointer list-none hover:bg-black/5 dark:hover:bg-white/5">
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: pillar.accent }}
                      />
                      <span>{pillar.shortName}</span>
                    </span>
                    <span className="text-[10px] font-mono-tabular opacity-60">
                      {tools.length}
                    </span>
                  </summary>
                  <div className="pl-2 space-y-0.5 pt-0.5">
                    {tools.map((t) => {
                      const active = t.id === toolId;
                      return (
                        <a
                          key={t.id}
                          href={t.href}
                          className="block px-2.5 py-1.5 rounded-lg text-sm truncate transition"
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--accent-primary)",
                                  color: "#fff",
                                  fontWeight: 600,
                                }
                              : { color: "var(--text-secondary)" }
                          }
                        >
                          {t.shortName}
                        </a>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </aside>
        )}

        {/* Main Tool Workspace */}
        <div className="flex-1 min-w-0 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <nav aria-label="Tool breadcrumb" className="tool-breadcrumb"><a href={`${base}/tools/`}>All tools</a><span aria-hidden="true">/</span><a href={`${base}${catMeta.hubHref}`}>{catMeta.name}</a></nav>
              <div className="flex items-center gap-2">
                {!sidebarOpen && (
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    aria-label="Show sidebar"
                    className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg studio-control text-[11px] font-semibold cursor-pointer"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                    <span>Tools</span>
                  </button>
                )}
                <span
                  className="text-[11px] font-mono-tabular uppercase tracking-wider font-semibold"
                  style={{ color: "var(--accent-primary)" }}
                >
                  {catMeta.name} · Files stay on your device
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {headline}
              </h1>
              <p
                className="text-xs sm:text-sm max-w-2xl"
                style={{ color: "var(--text-secondary)" }}
              >
                {subheadline}
              </p>
            </div>
          </div>

          <ol
            aria-label="How this tool works"
            className="flex flex-wrap gap-3 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            <li>1. Add your input</li>
            <li>2. Adjust settings</li>
            <li>3. Review the result</li>
            <li>4. Download or copy</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            {files.canSample && (
              <button
                type="button"
                className="discovery-filter"
                disabled={!interactive}
                onClick={files.sample}
              >
                Try a sample
              </button>
            )}
            <button
              type="button"
              className="discovery-filter"
              disabled={!interactive}
              aria-pressed={favorites.includes(toolId)}
              onClick={() => toggleFavorite(toolId)}
            >
              {favorites.includes(toolId)
                ? "Saved to favorites"
                : "Save to favorites"}
            </button>
          </div>
          {storageError && <p role="alert" className="text-sm">{storageError}</p>}
          {files.message && (
            <p role="status" className="text-sm">
              {files.message}
            </p>
          )}
          {files.error && (
            <div
              role="alert"
              className="rounded-xl p-4 bg-red-500/10 text-red-600 text-sm"
            >
              {files.error}
              <button
                type="button"
                className="underline ml-3"
                onClick={() => files.setError("")}
              >
                Dismiss
              </button>
            </div>
          )}
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Local processing · Up to 50 files · 100 MB each · 250 MB total. Tool-specific formats and smaller limits are listed below.
          </p>
          <div
            ref={workspace}
            data-testid={`suite-tool-${toolId}`}
            className="apple-card rounded-3xl p-4 sm:p-6"
            onInputCapture={(event) => { if (!(event.target instanceof HTMLInputElement && event.target.type==='file')) window.dispatchEvent(new Event(INPUT_CHANGED_EVENT)); }}
            onChangeCapture={(event) => {
              const input = event.target;
              if (input instanceof HTMLInputElement && input.type==='file' && input.files) {
                const selected=Array.from(input.files);
                if (!selected.length) return;
                if(selected.length>50 || selected.some(f=>f.size>100*1024*1024) || selected.reduce((n,f)=>n+f.size,0)>250*1024*1024) {
                  event.stopPropagation();input.value='';files.setError('Use up to 50 files, each under 100 MB and 250 MB in total. Try a smaller batch; your existing input is unchanged.');
                } else { files.setError(''); window.dispatchEvent(new Event(INPUT_CHANGED_EVENT)); }
              }
            }}
          >
            <fieldset disabled={!interactive} className="min-w-0 border-0 p-0 m-0">
            <ToolErrorBoundary key={session} onRetry={() => location.reload()}>
            <Suspense
              fallback={
                <div className="py-12 text-center text-xs font-mono-tabular opacity-70">
                  Loading {headline} locally...
                </div>
              }
            >
              {renderTool()}
            </Suspense>
            </ToolErrorBoundary>
            </fieldset>
          </div>
          <ToolResultPanel key={session} toolId={toolId} onReset={reset} />
          <LocalFormSettings root={workspace} toolId={toolId} />
        </div>
      </div>
    </div>
  );
};
