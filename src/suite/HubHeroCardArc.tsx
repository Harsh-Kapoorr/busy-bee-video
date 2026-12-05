import React from 'react';
import { FileText, Image as ImageIcon, Film, TrendingUp, Code2 } from 'lucide-react';
import type { IndustryPillarId } from '@/data/industry-pillars';

interface HubHeroCardArcProps {
  activePillar: IndustryPillarId | 'all';
  onSelectPillar: (pillar: IndustryPillarId) => void;
}

export const HubHeroCardArc: React.FC<HubHeroCardArcProps> = ({
  activePillar,
  onSelectPillar,
}) => {
  return (
    <div
      className="relative max-w-5xl mx-auto px-2 sm:px-4 pt-2 pb-6"
      style={{ perspective: '1350px' }}
    >
      {/* 5 Clean 3D-Tilted Industry Cards — Zero Overlap, Instant Clarity */}
      <div className="flex items-center justify-center gap-3 sm:gap-4 overflow-x-auto xl:overflow-visible no-scrollbar py-5 px-4">
        {/* Card 1: Far Left — PDF & Docs */}
        <button
          type="button"
          onClick={() => onSelectPillar('pdf-docs')}
          className="hero-arc-card relative overflow-hidden flex flex-col justify-between shrink-0 w-[166px] h-[202px] rounded-[24px] p-4 text-left bg-white/95 backdrop-blur-xl border text-[#0B1220] shadow-[0_24px_50px_-20px_rgba(4,18,61,0.32)] cursor-pointer"
          style={{
            borderColor: activePillar === 'pdf-docs' ? '#DC2626' : 'rgba(255,255,255,0.85)',
            transform: 'rotateY(16deg) translateZ(-26px) translateY(8px)',
          }}
        >
          <svg viewBox="0 0 150 130" fill="none" className="absolute -right-4 -top-2 w-28 h-28 opacity-85 pointer-events-none" aria-hidden="true">
            <rect x="44" y="16" width="56" height="72" rx="10" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.5" />
            <rect x="54" y="28" width="56" height="72" rx="10" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.5" />
            <line x1="66" y1="48" x2="98" y2="48" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="66" y1="60" x2="90" y2="60" stroke="#FCA5A5" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="66" y1="72" x2="94" y2="72" stroke="#FCA5A5" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-red-100 text-red-600 inline-flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">PDF &amp; Docs</div>
            <p className="text-[11px] text-slate-500 leading-snug">
              11 tools · Merge, split, compress &amp; sign
            </p>
          </div>
        </button>

        {/* Card 2: Inner Left — Images & Design */}
        <button
          type="button"
          onClick={() => onSelectPillar('images-design')}
          className="hero-arc-card relative overflow-hidden flex flex-col justify-between shrink-0 w-[176px] h-[212px] rounded-[24px] p-4 text-left text-white border shadow-[0_26px_56px_-18px_rgba(4,18,61,0.38)] cursor-pointer"
          style={{
            borderColor: activePillar === 'images-design' ? '#FACC15' : 'rgba(255,255,255,0.25)',
            background: 'linear-gradient(155deg, #1E1B4B 0%, #6D28D9 52%, #EC4899 100%)',
            transform: 'rotateY(7deg) translateZ(-8px) translateY(2px)',
          }}
        >
          <svg viewBox="0 0 180 140" fill="none" className="absolute inset-0 w-full h-full opacity-35 pointer-events-none" aria-hidden="true">
            <circle cx="135" cy="36" r="56" fill="#FDE047" fillOpacity="0.4" />
            <circle cx="48" cy="110" r="50" fill="#38BDF8" fillOpacity="0.35" />
            <path d="M0 92 Q 50 48, 100 84 T 180 62" stroke="white" strokeWidth="1.5" strokeOpacity="0.6" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm inline-flex items-center justify-center">
            <ImageIcon className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Images &amp; Design</div>
            <p className="text-[11px] text-white/85 leading-snug">
              15 tools · Mockups, grids, tier lists &amp; QR
            </p>
          </div>
        </button>

        {/* Card 3: Center — Video & Audio (Flagship Obsidian + Honey Yellow) */}
        <button
          type="button"
          onClick={() => onSelectPillar('video-audio')}
          className="hero-arc-center relative overflow-hidden shrink-0 w-[196px] h-[226px] rounded-[26px] p-5 text-left text-white border shadow-[0_30px_64px_-18px_rgba(4,18,61,0.52)] cursor-pointer flex flex-col justify-between"
          style={{
            borderColor: activePillar === 'video-audio' ? '#FACC15' : 'rgba(255,255,255,0.25)',
            background: 'linear-gradient(160deg, #0D111A 0%, #171E30 100%)',
            transform: 'translateZ(18px) translateY(-4px)',
          }}
        >
          <svg viewBox="0 0 190 120" fill="none" className="absolute inset-x-0 top-12 w-full h-24 opacity-45 pointer-events-none" aria-hidden="true">
            <rect x="14" y="34" width="162" height="28" rx="8" fill="#FFFFFF" fillOpacity="0.08" stroke="#FFFFFF" strokeOpacity="0.18" />
            <rect x="52" y="34" width="84" height="28" rx="6" fill="#FACC15" fillOpacity="0.22" stroke="#FACC15" strokeWidth="2" />
            <line x1="94" y1="20" x2="94" y2="76" stroke="#FACC15" strokeWidth="1.5" strokeDasharray="3 3" />
          </svg>
          <span className="relative z-10 w-9 h-9 rounded-xl bg-[#FACC15] text-[#0B1220] inline-flex items-center justify-center">
            <Film className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-base font-semibold">Video &amp; Audio</div>
            <p className="text-[11px] text-slate-300 leading-snug">
              32 tools · Shrink, trim, Reels, blur &amp; waveforms
            </p>
          </div>
        </button>

        {/* Card 4: Inner Right — Finance & Business */}
        <button
          type="button"
          onClick={() => onSelectPillar('finance-biz')}
          className="hero-arc-card relative overflow-hidden flex flex-col justify-between shrink-0 w-[176px] h-[212px] rounded-[24px] p-4 text-left text-white border shadow-[0_26px_56px_-18px_rgba(4,18,61,0.36)] cursor-pointer"
          style={{
            borderColor: activePillar === 'finance-biz' ? '#FACC15' : 'rgba(255,255,255,0.25)',
            background: 'linear-gradient(155deg, #0EA5E9 0%, #1D6CF6 100%)',
            transform: 'rotateY(-7deg) translateZ(-8px) translateY(2px)',
          }}
        >
          <svg viewBox="0 0 170 110" fill="none" className="absolute right-0 top-5 w-36 h-24 opacity-40 pointer-events-none" aria-hidden="true">
            {[22, 32, 42, 54, 68, 84].map((h, i) => (
              <rect key={i} x={34 + i * 18} y={96 - h} width="11" height={h} rx="4" fill="white" />
            ))}
            <path d="M36 74 L74 56 L110 38 L142 14" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-white/20 inline-flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Finance &amp; Biz</div>
            <p className="text-[11px] text-blue-100 leading-snug">
              9 tools · Invoices, EMI, SIP, rates &amp; GST
            </p>
          </div>
        </button>

        {/* Card 5: Far Right — Dev & Data */}
        <button
          type="button"
          onClick={() => onSelectPillar('dev-data')}
          className="hero-arc-card relative overflow-hidden flex flex-col justify-between shrink-0 w-[166px] h-[202px] rounded-[24px] p-4 text-left bg-white/95 backdrop-blur-xl border text-[#0B1220] shadow-[0_24px_50px_-20px_rgba(4,18,61,0.32)] cursor-pointer"
          style={{
            borderColor: activePillar === 'dev-data' ? '#059669' : '#FFFFFF',
            transform: 'rotateY(-16deg) translateZ(-26px) translateY(8px)',
          }}
        >
          <svg viewBox="0 0 150 130" fill="none" className="absolute -right-2 top-3 w-28 h-24 opacity-85 pointer-events-none" aria-hidden="true">
            <rect x="38" y="16" width="84" height="62" rx="10" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.5" />
            <text x="50" y="44" fill="#059669" fontSize="14" fontFamily="monospace" fontWeight="700">{'{ }'}</text>
            <line x1="50" y1="58" x2="104" y2="58" stroke="#6EE7B7" strokeWidth="3" strokeLinecap="round" />
            <line x1="50" y1="68" x2="86" y2="68" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 inline-flex items-center justify-center">
            <Code2 className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Dev &amp; Data</div>
            <p className="text-[11px] text-slate-500 leading-snug">
              11 tools · JSON/TS, CSV, diff, RegEx &amp; JWT
            </p>
          </div>
        </button>
      </div>
    </div>
  );
};
