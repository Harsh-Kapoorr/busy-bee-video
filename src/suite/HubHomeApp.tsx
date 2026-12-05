import React, { useMemo } from 'react';
import { ArrowUpRight, ArrowRight, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { INDUSTRY_PILLARS, getAllUnifiedTools } from '@/data/industry-pillars';
import { HeroAtmosphereCanvas } from '@/studio/HeroAtmosphereCanvas';
import { SuiteNav } from './SuiteNav';
import { SearchBox } from './SearchBox';
import { DropAnythingRouter } from './DropAnythingRouter';
import { ToolCard } from './ToolCard';
import { CategoryIcon } from './CategoryIcon';
import { COMMON_TASKS, FEATURED_IDS, COLLECTIONS } from './toolDiscovery';
import { useToolLibrary } from './useToolLibrary';
import { getBasePath } from './suiteUtils';
export const HubHomeApp: React.FC = () => {
  const base = getBasePath();
  const tools = useMemo(() => getAllUnifiedTools(base), [base]);
  const { favorites, recent } = useToolLibrary();
  const personal = [...new Set([...favorites, ...recent])].map(id => tools.find(t => t.id === id)).filter(t => !!t).slice(0, 4);
  return <div className="discovery-page directory-home">
    <div className="directory-brand-stage hero-sky-stage">
      <HeroAtmosphereCanvas />
      <SuiteNav activeCategory="home" overHero />
      <section className="directory-hero directory-container">
        <div className="directory-eyebrow"><span className="directory-live-dot" /> {tools.length} free tools. One Busy Bee.</div>
        <h1><span className="directory-headline-main">Free tools for every day</span><span className="directory-headline-accent">right in your browser</span></h1>
        <p className="directory-intro">Images, PDFs, video, audio, writing, data, and more. Find the tool you need. Everything stays private on your device.</p>
        <div className="directory-hero-search"><SearchBox /></div>
        <nav aria-label="Common tasks" className="directory-task-links"><span>I want to</span>{COMMON_TASKS.slice(0, 6).map(task => <a key={task} href={`${base}/tools/?task=${encodeURIComponent(task)}`}>{task.toLowerCase()} <ArrowUpRight size={12} /></a>)}</nav>
        <div className="directory-trust"><ShieldCheck size={15} /> Free to use <span>·</span> No sign-up <span>·</span> Files stay on your device</div>
      </section>
    </div>
    <main>
      <div className="directory-container directory-sections">
        <section id="categories" aria-labelledby="category-heading">
          <div className="directory-section-heading"><div><p className="directory-eyebrow">Your everyday toolkit</p><h2 id="category-heading">Browse by category</h2></div><span className="directory-muted">{tools.length} tools · {INDUSTRY_PILLARS.length} categories</span></div>
          <div className="category-grid">{INDUSTRY_PILLARS.map(p => <a key={p.id} href={`${base}${p.hubHref}`} className="directory-category" style={{ '--category-accent': p.accent } as React.CSSProperties}>
            <div className="directory-category-top"><span className="category-icon"><CategoryIcon id={p.id} /></span><ArrowUpRight size={17} /></div><h3>{p.name}</h3><p>{p.tagline}</p><span className="category-count">{tools.filter(t => t.pillar === p.id).length} {tools.filter(t => t.pillar === p.id).length === 1 ? 'tool' : 'tools'} <ArrowRight size={13} /></span>
          </a>)}</div>
        </section>
        {personal.length > 0 && <section aria-labelledby="shortcuts-heading"><div className="directory-section-heading"><div><p className="directory-eyebrow">Right where you left them</p><h2 id="shortcuts-heading">Your shortcuts</h2></div><a href={`${base}/tools/?view=favorites`}>Your saved tools <ArrowRight size={16} /></a></div><div className="directory-tool-grid">{personal.map(t => <ToolCard key={t.id} tool={t} />)}</div></section>}
        <section aria-labelledby="popular-heading"><div className="directory-section-heading"><div><p className="directory-eyebrow">Good places to start</p><h2 id="popular-heading">Everyday favorites</h2></div><a href={`${base}/tools/`}>Explore all tools <ArrowRight size={16} /></a></div><p className="directory-muted section-note">Hand-picked useful tools from every corner of the directory.</p><div className="directory-tool-grid">{FEATURED_IDS.map(id => tools.find(t => t.id === id)).filter(t => !!t).map(t => <ToolCard key={t.id} tool={t} />)}</div></section>
        <section id="collections" aria-labelledby="collections-heading"><div className="directory-section-heading"><div><p className="directory-eyebrow">Better together</p><h2 id="collections-heading">A toolkit for your kind of day.</h2></div><Sparkles size={24} /></div><div className="directory-collections">{COLLECTIONS.map((c, i) => <a key={c.id} className={`collection-card collection-${i}`} href={`${base}/tools/?collection=${c.id}`}><span className="collection-number">0{i + 1} <ArrowUpRight size={20} /></span><span className="directory-eyebrow">{c.label}</span><h3>{c.name}</h3><p>{c.description}</p><span className="collection-cta">Explore {c.ids.length} tools <ArrowRight size={15} /></span></a>)}</div></section>
        <section className="directory-file-section"><div><span className="category-icon"><Upload size={22} /></span><h2>Have a file?<br />Start right here.</h2><p className="directory-muted">Drop a file and we’ll help you find the right tool for it.</p></div><DropAnythingRouter compact /></section>
        <section className="directory-explore-banner"><div><p className="directory-eyebrow">Less searching. More doing.</p><h2>Your next useful find is waiting.</h2></div><a href={`${base}/tools/`} className="directory-primary-link">Browse all {tools.length} tools <ArrowUpRight size={18} /></a></section>
      </div>
    </main>
  </div>;
};
