import { AudioSample, Mp4OutputFormat } from 'mediabunny';
import { ensureAacEncoder } from './codecs';
import { runMediabunnyConversion } from './processor';
import { canStreamCopy } from './quality';
import type { MediaProbeInfo, ProcessResult } from './types';

/** Audio is processed a decoded block at a time. Video is never decoded when MP4 can copy it. */
export async function runAudioEffect(params: {
  file: File;
  probe: MediaProbeInfo;
  suffix: string;
  summary: string;
  transform: (data: Float32Array, timestamp: number, sampleRate: number, channel: number) => void;
  onProgress?: (p: number) => void;
}): Promise<ProcessResult> {
  await ensureAacEncoder();
  const copyVideo = canStreamCopy({ sourceVideoCodec: params.probe.videoCodec, sourceAudioCodec: null, targetContainer: 'mp4', requiresPixelModification: false, discardAudio: true }).allowed;
  const result = await runMediabunnyConversion({
    file: params.file, tracks: 'primary',
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4', outFileName: params.file.name.replace(/\.[^.]+$/, '') + params.suffix + '.mp4',
    video: copyVideo ? undefined : { codec: 'avc', forceTranscode: true },
    audio: {
      codec: 'aac', bitrate: 192_000, forceTranscode: true,
      process: (sample) => {
        const buffer = sample.toAudioBuffer();
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
          params.transform(buffer.getChannelData(channel), sample.timestamp, buffer.sampleRate, channel);
        }
        return AudioSample.fromAudioBuffer(buffer, sample.timestamp);
      },
    },
    usedStreamCopy: false,
    engineLabel: copyVideo ? 'Original video copied · AAC audio' : 'H.264 + AAC audio',
    summaryNote: params.summary + ' · Primary video/audio tracks',
    onProgress: params.onProgress,
  });
  result.engineLabel = result.preservedVideo ? 'Original video copied · AAC audio' : 'Video re-encoded · AAC audio';
  return result;
}
