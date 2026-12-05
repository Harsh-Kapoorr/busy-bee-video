import React, { useEffect, useRef, useState } from "react";
import { Sun, Moon, Search, Menu, X } from "lucide-react";
import { BeeLogo } from "@/studio/BeeLogo";
import { INDUSTRY_PILLARS, getCategoryPillar } from "@/data/industry-pillars";
import { initBusyBeeAgentBridge } from "@/agent/agentRuntime";
import { UniversalCommandPalette } from "./UniversalCommandPalette";
import { getBasePath } from "./suiteUtils";
export const SuiteNav: React.FC<{
  activeCategory?: string;
  overHero?: boolean;
  extraControls?: React.ReactNode;
}> = ({ activeCategory = "home", overHero = false, extraControls }) => {
  const base = getBasePath();
  const [theme, setTheme] = useState("light");
  const [search, setSearch] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const active = INDUSTRY_PILLARS.some((p) => p.id === activeCategory)
    ? activeCategory
    : getCategoryPillar(activeCategory);
  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") || "light");
    initBusyBeeAgentBridge();
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const links = (
    <>
      <a
        href={`${base}/tools/`}
        className="nav-category"
        aria-current={activeCategory === "all" ? "page" : undefined}
      >
        All tools
      </a>
      {INDUSTRY_PILLARS.map((p) => (
        <a
          key={p.id}
          href={`${base}${p.hubHref}`}
          aria-current={
            !["home", "all", "agents", "resources", "privacy"].includes(activeCategory) &&
            active === p.id
              ? "page"
              : undefined
          }
          className="nav-category"
        >
          {p.shortName}
        </a>
      ))}
    </>
  );
  return (
    <>
      <header className="sticky top-0 z-40 w-full">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-2">
          <div
            className={`rounded-2xl sm:rounded-full px-2 sm:px-3 min-h-14 flex items-center justify-between gap-2 ${overHero ? "glass-nav-pill text-white" : "glass-nav-solid"}`}
          >
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => drawer.current?.showModal()}
                className="lg:hidden nav-icon"
              >
                <Menu size={18} />
              </button>
              <a
                href={`${base}/`}
                className="flex items-center gap-2 font-semibold text-sm"
              >
                <BeeLogo className="w-7 h-7" />
                <span>Busy Bee</span>
              </a>
            </div>
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex gap-0.5 text-sm items-center"
            >
              <a className="nav-category" href={`${base}/`} aria-current={activeCategory === 'home' ? 'page' : undefined}>Discover</a>
              <a className="nav-category" href={`${base}/tools/`} aria-current={activeCategory === 'all' ? 'page' : undefined}>All tools</a>
              <details className="directory-nav-categories"><summary className="nav-category">Categories <span>⌄</span></summary><nav aria-label="Browse categories">{links}</nav></details>
              <a className="nav-category" href={`${base}/#collections`}>Collections</a>
              <a className="nav-category" href={`${base}/tools/?view=favorites`}>Saved tools</a>
              <a className="nav-category" href={`${base}/guides/`} aria-current={activeCategory === "resources" ? "page" : undefined}>Guides</a>
            </nav>
            <div className="flex gap-0.5 items-center shrink-0">
              <button
                type="button"
                aria-label="Search all tools"
                onClick={() => setSearch(true)}
                className="nav-icon"
              >
                <Search size={18} />
              </button>
              {extraControls}
              <button
                type="button"
                className="nav-icon"
                aria-label="Toggle light or dark theme"
                onClick={() => {
                  const next = theme === "light" ? "dark" : "light";
                  setTheme(next);
                  document.documentElement.setAttribute("data-theme", next);
                  try {
                    localStorage.setItem("busybee-theme", next);
                  } catch {
                    /* storage unavailable */
                  }
                }}
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
        </div>
      </header>
      <dialog
        ref={drawer}
        className="mobile-nav-dialog"
        aria-labelledby="nav-heading"
        onClick={(e) => {
          if (e.target === e.currentTarget) drawer.current?.close();
        }}
      >
        <div className="p-5 space-y-5">
          <div className="flex justify-between items-center">
            <h2 id="nav-heading" className="text-lg font-semibold">
              Browse Busy Bee
            </h2>
            <button
              className="nav-icon"
              aria-label="Close navigation"
              onClick={() => drawer.current?.close()}
              type="button"
            >
              <X size={20} />
            </button>
          </div>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {links}
            <a href={`${base}/guides/`} className="nav-category">Help & guides</a>
            <a href={`${base}/privacy/`} className="nav-category">Privacy & local data</a>
            <a href={`${base}/agents/`} className="nav-category">
              Developers & AI agents
            </a>
          </nav>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Your files stay on your device.
          </p>
        </div>
      </dialog>
      <UniversalCommandPalette open={search} onClose={() => setSearch(false)} />
    </>
  );
};
