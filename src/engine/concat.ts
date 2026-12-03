import { ALL_FORMATS, BlobSource, EncodedAudioPacketSource, EncodedPacketSink, EncodedVideoPacketSource, Input, Mp4OutputFormat, Output } from 'mediabunny';
import { createAdaptiveOutputTarget } from './io';
import type { MergeOptions, ProcessResult } from './types';

function configKey(config: VideoDecoderConfig | AudioDecoderConfig | null): string {
  return JSON.stringify(config, (key, value) => key === 'description' && value ? Array.from(new Uint8Array(value.buffer ?? value, value.byteOffset ?? 0, value.byteLength)) : value);
}

/** Conservative packet concat. Ambiguous timing/configuration falls back to the normalizer. */
export async function tryLosslessConcat(files: File[], options: MergeOptions, name: string, onProgress?: (p: number) => void): Promise<ProcessResult | null> {
  if (!options.preferStreamCopy) return null;
  const started = performance.now();
  const inputs = files.map(file => new Input({ source: new BlobSource(file), formats: ALL_FORMATS }));
  try {
    const tracks = await Promise.all(inputs.map(async input => ({ video: await input.getPrimaryVideoTrack(), audio: await input.getPrimaryAudioTrack() })));
    const first = tracks[0]!;
    if (!first.video || !['avc', 'hevc'].includes(first.video.codec ?? '')) return null;
    const videoConfig = await first.video.getDecoderConfig();
    const audioConfig = first.audio ? await first.audio.getDecoderConfig() : null;
    const matrix = await first.video.getTransformationMatrix();
    if (!videoConfig || (first.audio && first.audio.codec !== 'aac')) return null;
    const spans: number[] = [];
    for (const { video, audio } of tracks) {
      if (!video || Boolean(audio) !== Boolean(first.audio)) return null;
      if (await video.getDisplayWidth() !== options.targetWidth || await video.getDisplayHeight() !== options.targetHeight) return null;
      if (configKey(await video.getDecoderConfig()) !== configKey(videoConfig) || JSON.stringify(await video.getTransformationMatrix()) !== JSON.stringify(matrix)) return null;
      const stats = await video.computeFrameRateMetrics({ targetPacketCount: 256 });
      if (!stats.frameRateIsConstant || Math.abs(stats.averageFrameRate - options.targetFps) > 0.01) return null;
      // Negative priming, track offsets and unequal audio tails require the normalization path.
      if (Math.abs(await video.getFirstTimestamp()) > 1e-6) return null;
      const duration = await video.computeDuration();
      if (audio) {
        if (configKey(await audio.getDecoderConfig()) !== configKey(audioConfig) || Math.abs(await audio.getFirstTimestamp()) > 1e-6 || Math.abs(await audio.computeDuration() - duration) > 1 / audio.sampleRate) return null;
      }
      spans.push(duration);
    }
    const handle = await createAdaptiveOutputTarget();
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: handle.target });
    try {
      const videoSource = new EncodedVideoPacketSource(first.video.codec!);
      output.addVideoTrack(videoSource, { decoderConfig: videoConfig, transformationMatrix: matrix });
      const audioSource = first.audio ? new EncodedAudioPacketSource('aac') : null;
      if (audioSource && audioConfig) output.addAudioTrack(audioSource, { decoderConfig: audioConfig });
      await output.start();
      let offset = 0;
      for (let i = 0; i < tracks.length; i++) {
        const { video, audio } = tracks[i]!;
        for await (const packet of new EncodedPacketSink(video!).packets()) {
          await videoSource.add(packet.clone({ timestamp: packet.timestamp + offset }), { decoderConfig: videoConfig });
          onProgress?.((i + Math.max(0, packet.timestamp) / spans[i]!) / tracks.length);
        }
        if (audio && audioSource && audioConfig) {
          for await (const packet of new EncodedPacketSink(audio).packets()) {
            await audioSource.add(packet.clone({ timestamp: packet.timestamp + offset }), { decoderConfig: audioConfig });
            onProgress?.((i + 0.99) / tracks.length);
          }
        }
        offset += spans[i]!;
      }
      videoSource.close(); audioSource?.close();
      await output.finalize();
      const blob = await handle.finalize('video/mp4');
      onProgress?.(1);
      return { blob, fileName: name, mimeType: 'video/mp4', sizeBytes: blob.size, durationSec: offset, elapsedMs: Math.round(performance.now() - started), usedStreamCopy: true, preservedVideo: true, engineLabel: 'Lossless compatible-stream join', summaryNote: `${files.length} clips joined without decoding or re-encoding · Primary tracks` };
    } catch (error) {
      await output.cancel().catch(() => {}); await handle.cleanup(); throw error;
    }
  } finally { for (const input of inputs) input.dispose(); }
}
