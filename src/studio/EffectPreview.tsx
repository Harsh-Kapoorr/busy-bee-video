import React, { useEffect, useRef, useState } from 'react';
import { useStudioStore } from '@/store/studioStore';
import { drawPrivacyRegions } from '@/engine/privacy-regions';
import { colorFilterString, drawBorder, drawLetterbox, drawVignette, drawWatermark } from '@/engine/visual-effects';

export const VISUAL_PREVIEW_TOOLS = new Set(['watermark', 'color-filter', 'blur-video', 'letterbox', 'vignette', 'frame-video', 'fade-video']);

export const EffectPreview: React.FC<{ videoRef: React.RefObject<HTMLVideoElement | null> }> = ({ videoRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tool = useStudioStore(s => s.activeTool);
  const probe = useStudioStore(s => s.probe);
  const videoUrl = useStudioStore(s => s.videoUrl);
  const watermark = useStudioStore(s => s.watermark);
  const color = useStudioStore(s => s.colorFilter);
  const blur = useStudioStore(s => s.blurVideo);
  const letterbox = useStudioStore(s => s.letterbox);
  const vignette = useStudioStore(s => s.vignette);
  const frame = useStudioStore(s => s.frameVideo);
  const fade = useStudioStore(s => s.fadeVideo);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const video = videoRef.current, canvas = canvasRef.current;
    if (!video || !canvas || !probe) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let disposed = false, raf = 0;
    let logo: ImageBitmap | null = null;
    canvas.width = probe.displayWidth || probe.width;
    canvas.height = probe.displayHeight || probe.height;
    const draw = () => {
      if (disposed || video.readyState < 2) return;
      const w = canvas.width, h = canvas.height;
      ctx.filter = 'none'; ctx.globalAlpha = 1;
      const time = video.currentTime;
      switch (tool) {
        case 'watermark': drawWatermark(ctx, video, w, h, watermark, logo); break;
        case 'blur-video': drawPrivacyRegions(ctx, video, w, h, blur, time); break;
        case 'letterbox': drawLetterbox(ctx, video, w, h, letterbox); break;
        case 'vignette': drawVignette(ctx, video, w, h, vignette); break;
        case 'frame-video': drawBorder(ctx, video, w, h, frame); break;
        case 'color-filter': ctx.filter = colorFilterString(color); ctx.drawImage(video, 0, 0, w, h); ctx.filter = 'none'; break;
        case 'fade-video': {
          ctx.drawImage(video, 0, 0, w, h);
          const alpha = Math.max(fade.fadeInSec > 0 ? 1 - time / fade.fadeInSec : 0, fade.fadeOutSec > 0 ? 1 - (probe.duration - time) / fade.fadeOutSec : 0, 0);
          ctx.fillStyle = `rgba(0,0,0,${Math.min(1, alpha)})`; ctx.fillRect(0, 0, w, h); break;
        }
      }
      setVisible(true);
    };
    const tick = () => { if (disposed) return; draw(); if (!video.paused) raf = requestAnimationFrame(tick); };
    const play = () => { cancelAnimationFrame(raf); tick(); };
    for (const event of ['seeked', 'loadeddata', 'pause', 'timeupdate']) video.addEventListener(event, draw);
    video.addEventListener('play', play);
    if (watermark.logoFile && tool === 'watermark') {
      createImageBitmap(watermark.logoFile).then(bitmap => { if (disposed) bitmap.close(); else { logo = bitmap; draw(); } }).catch(() => setVisible(false));
    }
    draw();
    if (!video.paused) play();
    return () => {
      disposed = true; cancelAnimationFrame(raf); logo?.close();
      for (const event of ['seeked', 'loadeddata', 'pause', 'timeupdate']) video.removeEventListener(event, draw);
      video.removeEventListener('play', play);
    };
  }, [videoRef, probe, videoUrl, tool, watermark, color, blur, letterbox, vignette, frame, fade]);
  return <canvas ref={canvasRef} data-testid="effect-preview" aria-hidden="true" className="absolute inset-0 w-full h-full object-contain pointer-events-none" style={{ opacity: visible ? 1 : 0 }} />;
};
