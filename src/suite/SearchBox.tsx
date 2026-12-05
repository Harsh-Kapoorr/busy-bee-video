import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getAllUnifiedTools, getPillarMeta } from "@/data/industry-pillars";
import { getBasePath } from "./suiteUtils";
import { FEATURED_IDS, matchesTool } from "./toolDiscovery";
export function SearchBox({
  autoFocus = false,
  onNavigate,
}: {
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(autoFocus);
  const ref = useRef<HTMLInputElement>(null);
  const id = useId();
  const tools = useMemo(() => getAllUnifiedTools(getBasePath()), []);
  const matches = query.trim()
    ? tools.filter((t) => matchesTool(t, query))
    : FEATURED_IDS.map((id) => tools.find((t) => t.id === id)!).filter(Boolean);
  const shown = matches.slice(0, 8);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  function navigate(href: string) {
    onNavigate?.();
    window.location.assign(href);
  }
  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={`${id}-input`} className="sr-only">
        Search all Busy Bee tools
      </label>
      <input
        id={`${id}-input`}
        ref={ref}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-results`}
        aria-activedescendant={
          open && shown[active] ? `${id}-${active}` : undefined
        }
        placeholder="What would you like to do? Try merge PDF or invoice"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            setActive((i) =>
              Math.max(
                0,
                Math.min(
                  shown.length - 1,
                  i + (e.key === "ArrowDown" ? 1 : -1),
                ),
              ),
            );
          }
          if (e.key === "Escape") {
            e.stopPropagation();
            setOpen(false);
          }
          if (e.key === "Enter") {
            e.preventDefault();
            if (shown[active]) navigate(shown[active]!.href);
          }
        }}
        className="w-full p-4 rounded-2xl text-base studio-control"
      />
      {open && (
        <div className="search-results studio-panel rounded-2xl shadow-xl mt-2 p-2 absolute inset-x-0 z-30">
          <p
            role="status"
            className="px-3 py-2 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            {query
              ? `${matches.length} tools found`
              : "Popular tools · selected to get you started"}
          </p>
          <ul
            id={`${id}-results`}
            role="listbox"
            aria-label="Tool search results"
            className="max-h-72 overflow-y-auto"
          >
            {shown.map((t, i) => (
              <li
                id={`${id}-${i}`}
                key={t.id}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
              >
                <a
                  href={t.href}
                  onClick={onNavigate}
                  className={`block p-3 rounded-xl text-sm ${i === active ? "studio-control" : ""}`}
                >
                  <span className="font-semibold">{t.name}</span>
                  <span
                    className="block text-xs mt-1"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {getPillarMeta(t.pillar).shortName}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {!matches.length && (
            <p className="p-3 text-sm">
              No tools found. Try PDF, image, audio, invoice, or JSON.
            </p>
          )}
          <a
            className="block p-3 font-semibold text-sm"
            href={`${getBasePath()}/tools/${query ? `?q=${encodeURIComponent(query)}` : ""}`}
          >
            Browse all tools{query ? ` matching “${query}”` : ""}
          </a>
        </div>
      )}
    </div>
  );
}
