import React from "react";
import { SuiteNav } from "@/suite/SuiteNav";
import {
  ShieldCheck,
  Minimize2,
  Scissors,
  RefreshCw,
  Smartphone,
  Music,
  VolumeX,
  Volume2,
  Crop,
  Film,
  Layers,
  RotateCw,
  Repeat,
  Camera,
  EyeOff,
  FileSearch,
  FolderArchive,
  Rewind,
  Stamp,
  Sliders,
  Disc3,
  Eye,
  SunDim,
  SplitSquareHorizontal,
  FastForward,
  RectangleHorizontal,
  Gauge,
  ImagePlus,
  CircleDot,
  Square,
  AudioWaveform,
} from "lucide-react";
import { useStudioStore } from "@/store/studioStore";
import { TOOL_REGISTRY } from "./toolRegistry";

import type { ToolId } from "@/engine/types";

export const TOOL_ICONS: Record<ToolId, React.ReactNode> = {
  compress: <Minimize2 className="w-3.5 h-3.5" />,
  trim: <Scissors className="w-3.5 h-3.5" />,
  convert: <RefreshCw className="w-3.5 h-3.5" />,
  "iphone-fix": <Smartphone className="w-3.5 h-3.5" />,
  "extract-audio": <Music className="w-3.5 h-3.5" />,
  "volume-boost": <Volume2 className="w-3.5 h-3.5" />,
  mute: <VolumeX className="w-3.5 h-3.5" />,
  "extract-frames": <Camera className="w-3.5 h-3.5" />,
  "resize-crop": <Crop className="w-3.5 h-3.5" />,
  gif: <Film className="w-3.5 h-3.5" />,
  merge: <Layers className="w-3.5 h-3.5" />,
  "loop-video": <Repeat className="w-3.5 h-3.5" />,
  "rotate-speed": <RotateCw className="w-3.5 h-3.5" />,
  "strip-metadata": <EyeOff className="w-3.5 h-3.5" />,
  "video-inspector": <FileSearch className="w-3.5 h-3.5" />,
  batch: <FolderArchive className="w-3.5 h-3.5" />,
  "reverse-video": <Rewind className="w-3.5 h-3.5" />,
  watermark: <Stamp className="w-3.5 h-3.5" />,
  "color-filter": <Sliders className="w-3.5 h-3.5" />,
  "replace-audio": <Disc3 className="w-3.5 h-3.5" />,
  "blur-video": <Eye className="w-3.5 h-3.5" />,
  "fade-video": <SunDim className="w-3.5 h-3.5" />,
  "split-video": <SplitSquareHorizontal className="w-3.5 h-3.5" />,
  timelapse: <FastForward className="w-3.5 h-3.5" />,
  letterbox: <RectangleHorizontal className="w-3.5 h-3.5" />,
  "change-fps": <Gauge className="w-3.5 h-3.5" />,
  "image-to-video": <ImagePlus className="w-3.5 h-3.5" />,
  vignette: <CircleDot className="w-3.5 h-3.5" />,
  "frame-video": <Square className="w-3.5 h-3.5" />,
  "normalize-audio": <AudioWaveform className="w-3.5 h-3.5" />,
};

interface TopNavProps {
  overHero: boolean;
  showToolRail: boolean;
  onOpenCommandPalette: () => void;
}
export const TopNav: React.FC<TopNavProps> = ({
  overHero,
  showToolRail,
  onOpenCommandPalette,
}) => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const setShowPrivacyDrawer = useStudioStore((s) => s.setShowPrivacyDrawer);
  return (
    <>
      <SuiteNav
        activeCategory="video"
        overHero={overHero}
        extraControls={
          <>
            <button
              type="button"
              data-testid="privacy-verify-btn-mobile"
              aria-label="Verify local privacy"
              className="sm:hidden nav-icon text-xs"
              onClick={(event) => { event.currentTarget.focus(); setShowPrivacyDrawer(true); }}
            >
              Private
            </button>
            <button
              type="button"
              data-testid="privacy-verify-btn"
              aria-label="Verify local privacy"
              className="hidden sm:inline-flex nav-icon"
              onClick={(event) => { event.currentTarget.focus(); setShowPrivacyDrawer(true); }}
            >
              <ShieldCheck size={18} />
            </button>
          </>
        }
      />
      {showToolRail && (
        <div
          className="border-b sticky top-[76px] z-30"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="max-w-6xl mx-auto px-4 py-2 flex gap-2 overflow-x-auto">
            <button
              type="button"
              data-testid="open-command-palette-btn"
              onClick={onOpenCommandPalette}
              className="discovery-filter shrink-0"
            >
              Video tools
            </button>
            {TOOL_REGISTRY.map((tool) => (
              <button
                key={tool.id}
                type="button"
                data-testid={`tool-tab-${tool.id}`}
                aria-pressed={activeTool === tool.id}
                onClick={() => setActiveTool(tool.id)}
                className={`discovery-filter shrink-0 ${activeTool === tool.id ? "is-active" : ""}`}
              >
                {TOOL_ICONS[tool.id]}
                <span className="ml-2">{tool.shortName}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
