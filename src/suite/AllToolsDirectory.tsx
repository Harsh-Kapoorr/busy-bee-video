import React, { useMemo, useState } from 'react';
import { ArrowRight, LayoutGrid, List, Search } from 'lucide-react';
import { INDUSTRY_PILLARS, getAllUnifiedTools, type IndustryPillarId } from '@/data/industry-pillars';
import { getBasePath } from './suiteUtils';
import { COMMON_TASKS, COLLECTIONS, balancedTools, matchesTool, toolHasTask } from './toolDiscovery';
import { ToolCard } from './ToolCard';
import { CategoryIcon } from './CategoryIcon';
import { useDirectoryState } from './useDirectoryState';
import { copyText } from './suiteUtils';
import { useToolLibrary } from './useToolLibrary';
export const AllToolsDirectory: React.FC<{ initialPillar?: IndustryPillarId; compact?: boolean }> = ({ initialPillar, compact = false }) => {
  const tools = useMemo(() => balancedTools(getAllUnifiedTools(getBasePath())), []);
  const { query, pillar, task, view, collection, group, sort, layout, update } = useDirectoryState(initialPillar);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const { favorites, recent, clearRecent, storageError } = useToolLibrary();
  const activeCollection = COLLECTIONS.find(c => c.id === collection);
  const filtered = tools.filter(t => (pillar === 'all' || t.pillar === pillar) && (!group || t.group === group) && matchesTool(t, query) && toolHasTask(t, task) && (!activeCollection || activeCollection.ids.includes(t.id)) && (view === 'all' || (view === 'favorites' ? favorites : recent).includes(t.id)));
  if (view === 'recent') filtered.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id));
  else if (sort === 'az') filtered.sort((a, b) => a.name.localeCompare(b.name));
  const groups = [...new Set(tools.filter(t => t.pillar === pillar).map(t => t.group))];
  const changeCategory = (id: string) => { update({pillar:id, group:''}); setCategoriesOpen(false); };
  const reset = () => { update({query:'',pillar:initialPillar || 'all',task:'',view:'all',collection:'',group:'',sort:'recommended'}); };
  return <div id="all-tools-directory" className="directory-workspace">
    <aside className="directory-sidebar" aria-label="Directory filters">
      <p className="directory-eyebrow">Your workspace</p><div className="directory-library">{['all', 'favorites', 'recent'].map(v => <button key={v} aria-pressed={view === v} onClick={() => update({view:v})}>{v === 'all' ? 'All tools' : v === 'favorites' ? 'Favorites' : 'Recently opened'}<span aria-hidden="true">{v === 'all' ? tools.length : (v === 'favorites' ? favorites : recent).length}</span></button>)}</div>
      <p className="directory-eyebrow directory-desktop-category-label">Categories</p><button className="directory-mobile-categories" aria-expanded={categoriesOpen} aria-controls="directory-categories" onClick={() => setCategoriesOpen(!categoriesOpen)}>Categories: {INDUSTRY_PILLARS.find(p => p.id === pillar)?.shortName || 'All categories'}<span>{categoriesOpen ? '−' : '+'}</span></button><nav id="directory-categories" className={categoriesOpen ? 'is-open' : ''} aria-label="Tool categories"><button className={pillar === 'all' ? 'selected' : ''} aria-pressed={pillar === 'all'} onClick={() => changeCategory('all')}><LayoutGrid size={18} /> All categories <span>{tools.length}</span></button>{INDUSTRY_PILLARS.map(p => <button key={p.id} className={pillar === p.id ? 'selected' : ''} aria-pressed={pillar === p.id} onClick={() => changeCategory(p.id)}><CategoryIcon id={p.id} size={18} />{p.shortName}<span aria-hidden="true">{tools.filter(t => t.pillar === p.id).length}</span></button>)}</nav>
      <label className="directory-collection-select">Collections<select aria-label="Filter by collection" value={collection} onChange={e => update({collection:e.target.value})}><option value="">All collections</option>{COLLECTIONS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <p className="directory-sidebar-note">A little more useful.<br />A lot less hassle.</p>
    </aside>
    <div className="directory-results">
      {activeCollection && <div className="directory-collection-banner"><p className="directory-eyebrow">Curated collection</p><h2>{activeCollection.name}</h2><p>{activeCollection.description}</p><button onClick={() => update({collection:''})}>Clear collection ×</button></div>}
      <div className="directory-filter-bar"><label className="directory-search-field"><Search size={19} /><input type="search" aria-label="Search tool directory" data-testid="suite-directory-search" placeholder="Search by tool, task, or keyword…" value={query} onChange={e => update({query:e.target.value.slice(0,200)}, true)} /></label><label className="sr-only" htmlFor="directory-task">Task</label><select id="directory-task" aria-label="Filter by task" value={task} onChange={e => update({task:e.target.value})}><option value="">All tasks</option>{COMMON_TASKS.map(t => <option key={t}>{t}</option>)}</select></div>
      {pillar !== 'all' && <div className="directory-subgroups" aria-label="Tool subcategories"><button aria-pressed={!group} onClick={() => update({group:''})}>All in category</button>{groups.map(g => <button key={g} aria-pressed={group === g} onClick={() => update({group:g})}>{g}</button>)}</div>}
      <div className="directory-results-toolbar"><p role="status">{filtered.length} {filtered.length === 1 ? 'tool' : 'tools'} found</p><div><select aria-label="Sort tools" value={sort} onChange={e => update({sort:e.target.value})}><option value="recommended">Recommended</option><option value="az">Name: A–Z</option></select><button aria-label="Grid view" aria-pressed={layout === 'grid'} onClick={() => update({layout:'grid'})}><LayoutGrid size={18} /></button><button aria-label="List view" aria-pressed={layout === 'list'} onClick={() => update({layout:'list'})}><List size={18} /></button></div></div>
      {filtered.length ? <div className={`directory-results-grid ${layout === 'list' ? 'is-list' : ''}`}>{(compact ? filtered.slice(0, 12) : filtered).map(t => <ToolCard key={t.id} tool={t} />)}</div> : <div className="directory-empty"><Search size={30} /><h3>{view === 'favorites' ? 'Your useful things, saved here.' : view === 'recent' ? 'A fresh start.' : 'No tools found.'}</h3><p>{view === 'favorites' ? 'Tap the star on any tool to save it for next time.' : view === 'recent' ? 'Tools you open will appear here.' : 'Try another keyword or clear your filters.'}</p><button className="discovery-filter" onClick={reset}>Clear filters</button></div>}
      {compact && filtered.length > 12 && <a className="directory-primary-link" href={`${getBasePath()}/tools/`}>Browse all tools <ArrowRight size={16} /></a>}
      {view === "recent" && recent.length > 0 && <button type="button" className="discovery-filter mt-4" onClick={clearRecent}>Clear recent history</button>}
      <div className="flex flex-wrap items-center gap-3 mt-5"><button type="button" className="discovery-filter" onClick={async () => { try { await copyText(location.href); setNotice('View link copied. Save or share it to return to these filters.'); } catch { setNotice('Copy is unavailable. You can bookmark this page using your browser.'); } }}>Copy view link</button><button type="button" className="discovery-filter" onClick={reset}>Reset filters</button></div>
      {notice && <p role="status" className="text-sm mt-3">{notice}</p>}
      {storageError && <p role="alert" className="text-sm mt-3">{storageError}</p>}
      <p className="directory-storage-note">Favorites and history stay in this browser. Files are never saved in your tool history.</p>
    </div>
  </div>;
};
