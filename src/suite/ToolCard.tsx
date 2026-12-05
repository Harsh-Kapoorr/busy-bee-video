import { CategoryIcon } from "./CategoryIcon";
import { Star } from "lucide-react";
import { getPillarMeta, type UnifiedPillarTool } from "@/data/industry-pillars";
import { recordRecentTool, useToolLibrary } from "./useToolLibrary";
export function ToolCard({ tool }: { tool: UnifiedPillarTool }) {
  const { favorites, toggleFavorite, storageError } = useToolLibrary();
  const saved = favorites.includes(tool.id);
  return (
    <article className="tool-discovery-card studio-bento-card rounded-2xl p-4 relative flex flex-col gap-2">
      <div className="flex justify-between items-center gap-2">
        <span
          className="text-xs font-medium"
          style={{ color: "var(--text-secondary)" }}
        >
          <span className="tool-category-label" style={{ color: getPillarMeta(tool.pillar).accent }}><CategoryIcon id={tool.pillar} size={16} />{getPillarMeta(tool.pillar).shortName}</span>
        </span>
        <button
          className="favorite-button"
          type="button"
          aria-label={`${saved ? "Remove" : "Save"} ${tool.name} ${saved ? "from" : "to"} favorites`}
          aria-pressed={saved}
          onClick={() => toggleFavorite(tool.id)}
        >
          <Star size={17} fill={saved ? "#FACC15" : "none"} />
        </button>
      </div>
      <a
        href={tool.href}
        onClick={() => recordRecentTool(tool.id)}
        className="tool-card-link font-semibold text-base"
      >
        <h3>{tool.name}</h3>
      </a>
      <p
        className="text-sm leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        {tool.description}
      </p>
      {storageError && <p role="alert" className="text-sm">{storageError}</p>}
      <span
        className="text-xs mt-auto pt-2"
        style={{ color: "var(--text-secondary)" }}
      >
        {tool.chip}
      </span>
    </article>
  );
}
