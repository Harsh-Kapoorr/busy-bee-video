import React from 'react';
import { Sliders, Volume2, Camera, Film, Crop, Minimize2, Scissors } from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';
import type { ToolId } from '@/engine/types';

interface HeroCardArcProps {
  onSelectTool: (id: ToolId) => void;
}

export const HeroCardArc: React.FC<HeroCardArcProps> = ({ onSelectTool }) => {
  const activeTool = useStudioStore((s) => s.activeTool);

  return (
    <div
      className="relative max-w-6xl mx-auto px-2 sm:px-4 pt-2 pb-6"
      style={{ perspective: '1350px' }}
    >
      {/* 7 Plain-English Visual Tool Cards with Bespoke Aesthetic Background Graphics */}
      <div className="flex items-center justify-center gap-2.5 sm:gap-3.5 overflow-x-auto lg:overflow-visible no-scrollbar py-5 px-4">
        {/* Card 1: Far Left — Shrink Video */}
        <button
          type="button"
          data-ml-goal="hero_tool_click"
          data-ml-goal-tool="compress"
          onClick={() => onSelectTool('compress')}
          className="hero-arc-card relative overflow-hidden hidden md:flex flex-col justify-between shrink-0 w-[154px] h-[192px] rounded-[22px] p-4 text-left bg-white/95 backdrop-blur-xl border text-[#0B1220] shadow-[0_24px_50px_-20px_rgba(4,18,61,0.32)] cursor-pointer"
          style={{
            borderColor: activeTool === 'compress' ? '#1D6CF6' : 'rgba(255,255,255,0.85)',
            transform: 'rotateY(22deg) translateZ(-44px) translateY(12px)',
          }}
        >
          {/* Concentric compression ring graphic */}
          <svg viewBox="0 0 160 120" fill="none" className="absolute -right-6 -top-4 w-32 h-28 opacity-40 pointer-events-none" aria-hidden="true">
            <circle cx="110" cy="40" r="56" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="110" cy="40" r="38" stroke="#F59E0B" strokeWidth="1.5" />
            <circle cx="110" cy="40" r="20" fill="#FEF3C7" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-amber-100 text-amber-700 inline-flex items-center justify-center">
            <Minimize2 className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Shrink Video</div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Make big files small for WhatsApp &amp; Discord
            </p>
          </div>
        </button>

        {/* Card 2: Mid Left — Fix Colors */}
        <button
          type="button"
          data-ml-goal="hero_tool_click"
          data-ml-goal-tool="color-filter"
          onClick={() => onSelectTool('color-filter')}
          className="hero-arc-card relative overflow-hidden hidden sm:flex flex-col justify-between shrink-0 w-[162px] h-[202px] rounded-[24px] p-4 text-left text-white border shadow-[0_26px_54px_-18px_rgba(4,18,61,0.38)] cursor-pointer"
          style={{
            borderColor: activeTool === 'color-filter' ? '#FACC15' : 'rgba(255,255,255,0.25)',
            background: 'linear-gradient(155deg, #1E1B4B 0%, #4338CA 55%, #F59E0B 100%)',
            transform: 'rotateY(14deg) translateZ(-20px) translateY(5px)',
          }}
        >
          {/* Prismatic color spectrum wave graphic */}
          <svg viewBox="0 0 180 140" fill="none" className="absolute inset-0 w-full h-full opacity-35 pointer-events-none" aria-hidden="true">
            <circle cx="135" cy="36" r="58" fill="#FDE047" fillOpacity="0.4" />
            <circle cx="48" cy="110" r="52" fill="#38BDF8" fillOpacity="0.35" />
            <path d="M0 92 Q 50 48, 100 84 T 180 62" stroke="white" strokeWidth="1.5" strokeOpacity="0.6" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm inline-flex items-center justify-center">
            <Sliders className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Fix Colors</div>
            <p className="text-[11px] text-white/85 leading-snug">
              Brighten dark clips or add a cinematic look
            </p>
          </div>
        </button>

        {/* Card 3: Inner Left — Resize for Reels */}
        <button
          type="button"
          data-ml-goal="hero_tool_click"
          data-ml-goal-tool="resize-crop"
          onClick={() => onSelectTool('resize-crop')}
          className="hero-arc-card relative overflow-hidden flex flex-col justify-between shrink-0 w-[170px] h-[210px] rounded-[24px] p-4 text-left bg-white/95 backdrop-blur-xl border text-[#0B1220] shadow-[0_26px_56px_-18px_rgba(4,18,61,0.34)] cursor-pointer"
          style={{
            borderColor: activeTool === 'resize-crop' ? '#1D6CF6' : '#FFFFFF',
            transform: 'rotateY(6deg) translateZ(-6px) translateY(2px)',
          }}
        >
          {/* Sleek vertical 9:16 phone frame graphic */}
          <svg viewBox="0 0 140 160" fill="none" className="absolute -right-2 top-3 w-24 h-28 opacity-85 pointer-events-none" aria-hidden="true">
            <rect x="46" y="8" width="58" height="102" rx="14" fill="#DBEAFE" stroke="#3B82F6" strokeWidth="1.5" />
            <rect x="54" y="18" width="42" height="82" rx="8" fill="#60A5FA" fillOpacity="0.35" />
            <rect x="65" y="12" width="20" height="3" rx="1.5" fill="#2563EB" fillOpacity="0.4" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-blue-100 text-blue-600 inline-flex items-center justify-center">
            <Crop className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Resize for Reels</div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Turn wide videos into vertical TikTok &amp; Reels
            </p>
          </div>
        </button>

        {/* Card 4: Center — Trim & Cut */}
        <button
          type="button"
          data-ml-goal="hero_tool_click"
          data-ml-goal-tool="trim"
          onClick={() => onSelectTool('trim')}
          className="hero-arc-center relative overflow-hidden shrink-0 w-[188px] h-[220px] rounded-[26px] p-5 text-left text-white border shadow-[0_30px_64px_-18px_rgba(4,18,61,0.52)] cursor-pointer flex flex-col justify-between"
          style={{
            borderColor: activeTool === 'trim' ? '#FACC15' : 'rgba(255,255,255,0.25)',
            background: 'linear-gradient(160deg, #0D111A 0%, #171E30 100%)',
            transform: 'translateZ(18px) translateY(-4px)',
          }}
        >
          {/* Crisp filmstrip timeline cut graphic */}
          <svg viewBox="0 0 190 120" fill="none" className="absolute inset-x-0 top-12 w-full h-24 opacity-45 pointer-events-none" aria-hidden="true">
            <rect x="14" y="34" width="162" height="28" rx="8" fill="#FFFFFF" fillOpacity="0.08" stroke="#FFFFFF" strokeOpacity="0.18" />
            <rect x="52" y="34" width="84" height="28" rx="6" fill="#FACC15" fillOpacity="0.22" stroke="#FACC15" strokeWidth="2" />
            <line x1="94" y1="20" x2="94" y2="76" stroke="#FACC15" strokeWidth="1.5" strokeDasharray="3 3" />
          </svg>
          <span className="relative z-10 w-9 h-9 rounded-xl bg-[#FACC15] text-[#0B1220] inline-flex items-center justify-center">
            <Scissors className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-base font-semibold">Trim &amp; Cut</div>
            <p className="text-[11px] text-slate-300 leading-snug">
              Cut out the start, end, or any awkward middle part
            </p>
          </div>
        </button>

        {/* Card 5: Inner Right — Boost Volume */}
        <button
          type="button"
          data-ml-goal="hero_tool_click"
          data-ml-goal-tool="volume-boost"
          onClick={() => onSelectTool('volume-boost')}
          className="hero-arc-card relative overflow-hidden flex flex-col justify-between shrink-0 w-[170px] h-[210px] rounded-[24px] p-4 text-left text-white border shadow-[0_26px_56px_-18px_rgba(4,18,61,0.36)] cursor-pointer"
          style={{
            borderColor: activeTool === 'volume-boost' ? '#FACC15' : 'rgba(255,255,255,0.25)',
            background: 'linear-gradient(155deg, #0EA5E9 0%, #1D6CF6 100%)',
            transform: 'rotateY(-6deg) translateZ(-6px) translateY(2px)',
          }}
        >
          {/* Radiant acoustic equalizer wave graphic */}
          <svg viewBox="0 0 170 110" fill="none" className="absolute right-0 top-6 w-36 h-24 opacity-40 pointer-events-none" aria-hidden="true">
            {[24, 52, 38, 74, 58, 86, 46, 68, 34].map((h, i) => (
              <rect key={i} x={24 + i * 14} y={96 - h} width="7" height={h} rx="3.5" fill="white" />
            ))}
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-white/20 inline-flex items-center justify-center">
            <Volume2 className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Boost Volume</div>
            <p className="text-[11px] text-blue-100 leading-snug">
              Make quiet recordings up to 4x louder clearly
            </p>
          </div>
        </button>

        {/* Card 6: Mid Right — Grab a Photo */}
        <button
          type="button"
          data-ml-goal="hero_tool_click"
          data-ml-goal-tool="extract-frames"
          onClick={() => onSelectTool('extract-frames')}
          className="hero-arc-card relative overflow-hidden hidden sm:flex flex-col justify-between shrink-0 w-[162px] h-[202px] rounded-[24px] p-4 text-left bg-white/95 backdrop-blur-xl border text-[#0B1220] shadow-[0_26px_54px_-18px_rgba(4,18,61,0.32)] cursor-pointer"
          style={{
            borderColor: activeTool === 'extract-frames' ? '#1D6CF6' : '#FFFFFF',
            transform: 'rotateY(-14deg) translateZ(-20px) translateY(5px)',
          }}
        >
          {/* Stacked polaroid frames graphic */}
          <svg viewBox="0 0 150 130" fill="none" className="absolute -right-2 top-3 w-28 h-24 opacity-90 pointer-events-none" aria-hidden="true">
            <rect x="44" y="18" width="66" height="50" rx="8" transform="rotate(-10 44 18)" fill="#E2E8F0" stroke="white" strokeWidth="2" />
            <rect x="52" y="24" width="66" height="50" rx="8" transform="rotate(6 52 24)" fill="#A7F3D0" stroke="white" strokeWidth="2.5" />
            <circle cx="78" cy="46" r="7" fill="#059669" fillOpacity="0.45" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 inline-flex items-center justify-center">
            <Camera className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Grab a Photo</div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Save any moment from your video as a crisp PNG
            </p>
          </div>
        </button>

        {/* Card 7: Far Right — Make a GIF */}
        <button
          type="button"
          data-ml-goal="hero_tool_click"
          data-ml-goal-tool="gif"
          onClick={() => onSelectTool('gif')}
          className="hero-arc-card relative overflow-hidden hidden md:flex flex-col justify-between shrink-0 w-[154px] h-[192px] rounded-[22px] p-4 text-left text-[#0B1220] border shadow-[0_24px_50px_-20px_rgba(4,18,61,0.32)] cursor-pointer"
          style={{
            borderColor: activeTool === 'gif' ? '#0B1220' : 'rgba(253,224,71,0.9)',
            background: 'linear-gradient(155deg, #FEF08A 0%, #FACC15 100%)',
            transform: 'rotateY(-22deg) translateZ(-44px) translateY(12px)',
          }}
        >
          {/* Looping film sprocket frames graphic */}
          <svg viewBox="0 0 150 120" fill="none" className="absolute -right-3 top-4 w-28 h-24 opacity-30 pointer-events-none" aria-hidden="true">
            <rect x="30" y="14" width="44" height="32" rx="6" stroke="#0B1220" strokeWidth="2" />
            <rect x="56" y="34" width="44" height="32" rx="6" fill="#0B1220" fillOpacity="0.15" stroke="#0B1220" strokeWidth="2" />
            <rect x="82" y="54" width="44" height="32" rx="6" stroke="#0B1220" strokeWidth="2" />
          </svg>
          <span className="relative z-10 w-8 h-8 rounded-xl bg-black/10 inline-flex items-center justify-center">
            <Film className="w-4 h-4" />
          </span>
          <div className="relative z-10 space-y-1">
            <div className="text-sm font-semibold">Make a GIF</div>
            <p className="text-[11px] text-slate-800/85 leading-snug">
              Turn short clips into smooth looping GIFs
            </p>
          </div>
        </button>
      </div>
    </div>
  );
};
