import type {
  CompressOptions,
  ConvertOptions,
  DeviceProfile,
  ExtractAudioOptions,
  GifOptions,
  IphoneFixOptions,
  MediaProbeInfo,
  MergeOptions,
  MuteOptions,
  PreviewSliceResult,
  ProcessResult,
  ResizeCropOptions,
  RotateSpeedOptions,
  StripMetadataOptions,
  TrimOptions,
} from './types';

interface PendingJob {
  resolve: (value: any) => void;
  reject: (err: Error) => void;
  onProgress?: (p: number) => void;
}

class MediaWorkerClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingJob>();
  private seq = 0;
  private localControllers = new Set<AbortController>();

  private async runLocal<T>(run: (progress: ((p: number) => void) & { signal: AbortSignal }) => Promise<T>, onProgress?: (p: number) => void): Promise<T> {
    const controller = new AbortController();
    this.localControllers.add(controller);
    const check = () => { if (controller.signal.aborted) throw new DOMException('Export canceled.', 'AbortError'); };
    const progress = Object.assign((p: number) => { check(); onProgress?.(p); }, { signal: controller.signal });
    try {
      check();
      const result = await run(progress);
      check();
      return result;
    } finally { this.localControllers.delete(controller); }
  }

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null;
    if (!this.worker) {
      try {
        this.worker = new Worker(new URL('./worker.ts', import.meta.url), {
          type: 'module',
        });
        this.worker.addEventListener('message', (event: MessageEvent) => {
          const msg = event.data as {
            id: string;
            kind: 'progress' | 'result' | 'error';
            progress?: number;
            result?: unknown;
            error?: string;
          };
          const job = this.pending.get(msg.id);
          if (!job) return;
          if (msg.kind === 'progress') {
            job.onProgress?.(msg.progress ?? 0);
          } else if (msg.kind === 'result') {
            this.pending.delete(msg.id);
            job.resolve(msg.result);
          } else if (msg.kind === 'error') {
            this.pending.delete(msg.id);
            job.reject(new Error(msg.error || 'Media processing failed.'));
          }
        });
        this.worker.addEventListener('error', (err) => {
          for (const [, job] of this.pending) {
            job.reject(new Error(err.message || 'Media worker crashed unexpectedly.'));
          }
          this.pending.clear();
          this.worker?.terminate();
          this.worker = null;
        });
      } catch {
        this.worker = null;
      }
    }
    return this.worker;
  }

  private dispatch<T>(payload: Record<string, unknown>, onProgress?: (p: number) => void): Promise<T> {
    const worker = this.ensureWorker();
    if (!worker) {
      // Fallback to dynamic main-thread import only if Worker construction is blocked
      return this.runLocal(progress => this.dispatchMainThread<T>(payload, progress), onProgress);
    }
    const id = `job-${++this.seq}-${Date.now()}`;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject, onProgress });
      worker.postMessage({ ...payload, id });
    });
  }

  private async dispatchMainThread<T>(
    payload: Record<string, unknown>,
    onProgress?: (p: number) => void
  ): Promise<T> {
    const proc = await import('./processor');
    const prof = await import('./profiler');
    switch (payload.type) {
      case 'profile':
        return (await prof.getDeviceProfile()) as T;
      case 'probe':
        return (await proc.probeMediaFile(payload.file as File)) as T;
      case 'compress':
        return (await proc.runCompressTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as CompressOptions, onProgress)) as T;
      case 'trim':
        return (await proc.runTrimTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as TrimOptions, onProgress)) as T;
      case 'convert':
        return (await proc.runConvertTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as ConvertOptions, onProgress)) as T;
      case 'iphone-fix':
        return (await proc.runIphoneFixTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as IphoneFixOptions, onProgress)) as T;
      case 'extract-audio':
        return (await proc.runExtractAudioTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as ExtractAudioOptions, onProgress)) as T;
      case 'mute':
        return (await proc.runMuteTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as MuteOptions, onProgress)) as T;
      case 'resize-crop':
        return (await proc.runResizeCropTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as ResizeCropOptions, onProgress)) as T;
      case 'gif':
        return (await proc.runGifTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as GifOptions, onProgress)) as T;
      case 'merge':
        return (await proc.runMergeTool(payload.files as File[], payload.options as MergeOptions, onProgress)) as T;
      case 'rotate-speed':
        return (await proc.runRotateSpeedTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as RotateSpeedOptions, onProgress)) as T;
      case 'strip-metadata':
        return (await proc.runStripMetadataTool(payload.file as File, payload.probe as MediaProbeInfo, payload.options as StripMetadataOptions, onProgress)) as T;
      case 'preview-slice':
        return (await proc.generatePreviewSlice({
          file: payload.file as File,
          probe: payload.probe as MediaProbeInfo,
          startSec: payload.startSec as number,
          compressOptions: payload.compressOptions as CompressOptions | undefined,
          iphoneOptions: payload.iphoneOptions as IphoneFixOptions | undefined,
        })) as T;
      default:
        throw new Error(`Unknown job type: ${String(payload.type)}`);
    }
  }

  getProfile(): Promise<DeviceProfile> {
    return this.dispatch<DeviceProfile>({ type: 'profile' });
  }

  probe(file: File): Promise<MediaProbeInfo> {
    return this.dispatch<MediaProbeInfo>({ type: 'probe', file });
  }

  compress(file: File, probe: MediaProbeInfo, options: CompressOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'compress', file, probe, options }, onProgress);
  }

  trim(file: File, probe: MediaProbeInfo, options: TrimOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'trim', file, probe, options }, onProgress);
  }

  convert(file: File, probe: MediaProbeInfo, options: ConvertOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'convert', file, probe, options }, onProgress);
  }

  iphoneFix(file: File, probe: MediaProbeInfo, options: IphoneFixOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'iphone-fix', file, probe, options }, onProgress);
  }

  extractAudio(file: File, probe: MediaProbeInfo, options: ExtractAudioOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'extract-audio', file, probe, options }, onProgress);
  }

  mute(file: File, probe: MediaProbeInfo, options: MuteOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'mute', file, probe, options }, onProgress);
  }

  resizeCrop(file: File, probe: MediaProbeInfo, options: ResizeCropOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'resize-crop', file, probe, options }, onProgress);
  }

  gif(file: File, probe: MediaProbeInfo, options: GifOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    // Quantization stays off the UI thread; terminating the worker cancels CPU-bound GIF work.
    return this.dispatch<ProcessResult>({ type: 'gif', file, probe, options }, onProgress);
  }

  merge(files: File[], options: MergeOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(progress => this.dispatchMainThread<ProcessResult>({ type: 'merge', files, options }, progress), onProgress);
  }

  rotateSpeed(file: File, probe: MediaProbeInfo, options: RotateSpeedOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(progress => this.dispatchMainThread<ProcessResult>({ type: 'rotate-speed', file, probe, options }, progress), onProgress);
  }

  stripMetadata(file: File, probe: MediaProbeInfo, options: StripMetadataOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.dispatch<ProcessResult>({ type: 'strip-metadata', file, probe, options }, onProgress);
  }

  async extractFrames(
    file: File,
    probe: MediaProbeInfo,
    options: import('./types').ExtractFramesOptions,
    onProgress?: (p: number) => void
  ): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./extra-tools');
      progress(0);
      return mod.runExtractFramesTool(file, probe, options, progress);
    }, onProgress);
  }

  async volumeBoost(
    file: File,
    probe: MediaProbeInfo,
    options: import('./types').VolumeBoostOptions,
    onProgress?: (p: number) => void
  ): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./extra-tools');
      progress(0);
      return mod.runVolumeBoostTool(file, probe, options, progress);
    }, onProgress);
  }

  async loopVideo(
    file: File,
    probe: MediaProbeInfo,
    options: import('./types').LoopVideoOptions,
    onProgress?: (p: number) => void
  ): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./extra-tools');
      progress(0);
      return mod.runLoopVideoTool(file, probe, options, progress);
    }, onProgress);
  }

  async reverseVideo(
    file: File,
    probe: MediaProbeInfo,
    options: import('./types').ReverseVideoOptions,
    onProgress?: (p: number) => void
  ): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./extra-tools');
      progress(0);
      return mod.runReverseVideoTool(file, probe, options, progress);
    }, onProgress);
  }

  async watermark(
    file: File,
    probe: MediaProbeInfo,
    options: import('./types').WatermarkOptions,
    onProgress?: (p: number) => void
  ): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./extra-tools');
      progress(0);
      return mod.runWatermarkTool(file, probe, options, progress);
    }, onProgress);
  }

  async colorFilter(
    file: File,
    probe: MediaProbeInfo,
    options: import('./types').ColorFilterOptions,
    onProgress?: (p: number) => void
  ): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./extra-tools');
      progress(0);
      return mod.runColorFilterTool(file, probe, options, progress);
    }, onProgress);
  }

  async replaceAudio(
    file: File,
    probe: MediaProbeInfo,
    options: import('./types').ReplaceAudioOptions,
    onProgress?: (p: number) => void
  ): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./extra-tools');
      progress(0);
      return mod.runReplaceAudioTool(file, probe, options, progress);
    }, onProgress);
  }

  async blurVideo(file: File, probe: MediaProbeInfo, options: import('./types').BlurVideoOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runBlurVideoTool(file, probe, options, progress);
    }, onProgress);
  }

  async fadeVideo(file: File, probe: MediaProbeInfo, options: import('./types').FadeVideoOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runFadeVideoTool(file, probe, options, progress);
    }, onProgress);
  }

  async splitVideo(file: File, probe: MediaProbeInfo, options: import('./types').SplitVideoOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runSplitVideoTool(file, probe, options, progress);
    }, onProgress);
  }

  async timelapse(file: File, probe: MediaProbeInfo, options: import('./types').TimelapseOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runTimelapseTool(file, probe, options, progress);
    }, onProgress);
  }

  async letterbox(file: File, probe: MediaProbeInfo, options: import('./types').LetterboxOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runLetterboxTool(file, probe, options, progress);
    }, onProgress);
  }

  async changeFps(file: File, probe: MediaProbeInfo, options: import('./types').ChangeFpsOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runChangeFpsTool(file, probe, options, progress);
    }, onProgress);
  }

  async imageToVideo(file: File, probe: MediaProbeInfo, options: import('./types').ImageToVideoOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runImageToVideoTool(file, probe, options, progress);
    }, onProgress);
  }

  async vignette(file: File, probe: MediaProbeInfo, options: import('./types').VignetteOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runVignetteTool(file, probe, options, progress);
    }, onProgress);
  }

  async frameVideo(file: File, probe: MediaProbeInfo, options: import('./types').FrameVideoOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runFrameVideoTool(file, probe, options, progress);
    }, onProgress);
  }

  async normalizeAudio(file: File, probe: MediaProbeInfo, options: import('./types').NormalizeAudioOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
    return this.runLocal(async progress => {
      const mod = await import('./pro-tools');
      progress(0);
      return mod.runNormalizeAudioTool(file, probe, options, progress);
    }, onProgress);
  }

  previewSlice(params: {
    file: File;
    probe: MediaProbeInfo;
    startSec: number;
    compressOptions?: CompressOptions;
    iphoneOptions?: IphoneFixOptions;
  }): Promise<PreviewSliceResult> {
    return this.dispatch<PreviewSliceResult>({ type: 'preview-slice', ...params });
  }

  cancelAll(): void {
    for (const controller of this.localControllers) controller.abort();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const [, job] of this.pending) {
      job.reject(new DOMException('Export canceled.', 'AbortError'));
    }
    this.pending.clear();
  }
}

export const mediaEngine = new MediaWorkerClient();
