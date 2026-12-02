import {
  probeMediaFile,
  runCompressTool,
  runConvertTool,
  runExtractAudioTool,
  runGifTool,
  runIphoneFixTool,
  runMergeTool,
  runMuteTool,
  runResizeCropTool,
  runRotateSpeedTool,
  runStripMetadataTool,
  runTrimTool,
  generatePreviewSlice,
} from './processor';
import { getDeviceProfile } from './profiler';

export type EngineRequest =
  | { id: string; type: 'profile' }
  | { id: string; type: 'probe'; file: File }
  | { id: string; type: 'compress'; file: File; probe: any; options: any }
  | { id: string; type: 'trim'; file: File; probe: any; options: any }
  | { id: string; type: 'convert'; file: File; probe: any; options: any }
  | { id: string; type: 'iphone-fix'; file: File; probe: any; options: any }
  | { id: string; type: 'extract-audio'; file: File; probe: any; options: any }
  | { id: string; type: 'mute'; file: File; probe: any; options: any }
  | { id: string; type: 'resize-crop'; file: File; probe: any; options: any }
  | { id: string; type: 'gif'; file: File; probe: any; options: any }
  | { id: string; type: 'merge'; files: File[]; options: any }
  | { id: string; type: 'rotate-speed'; file: File; probe: any; options: any }
  | { id: string; type: 'strip-metadata'; file: File; probe: any; options: any }
  | { id: string; type: 'preview-slice'; file: File; probe: any; startSec: number; compressOptions?: any; iphoneOptions?: any };

self.addEventListener('message', async (event: MessageEvent<EngineRequest>) => {
  const req = event.data;
  const postProgress = (progress: number) => {
    self.postMessage({ id: req.id, kind: 'progress', progress });
  };

  try {
    let result: unknown;
    switch (req.type) {
      case 'profile':
        result = await getDeviceProfile();
        break;
      case 'probe':
        result = await probeMediaFile(req.file);
        break;
      case 'compress':
        result = await runCompressTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'trim':
        result = await runTrimTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'convert':
        result = await runConvertTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'iphone-fix':
        result = await runIphoneFixTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'extract-audio':
        result = await runExtractAudioTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'mute':
        result = await runMuteTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'resize-crop':
        result = await runResizeCropTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'gif':
        result = await runGifTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'merge':
        result = await runMergeTool(req.files, req.options, postProgress);
        break;
      case 'rotate-speed':
        result = await runRotateSpeedTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'strip-metadata':
        result = await runStripMetadataTool(req.file, req.probe, req.options, postProgress);
        break;
      case 'preview-slice':
        result = await generatePreviewSlice({
          file: req.file,
          probe: req.probe,
          startSec: req.startSec,
          compressOptions: req.compressOptions,
          iphoneOptions: req.iphoneOptions,
        });
        break;
    }
    self.postMessage({ id: req.id, kind: 'result', result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({ id: req.id, kind: 'error', error: message });
  }
});
