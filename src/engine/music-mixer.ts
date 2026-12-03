import { ALL_FORMATS, AudioBufferSink, AudioBufferSource, BlobSource, EncodedPacketSink, EncodedVideoPacketSource, Input, Mp4OutputFormat, Output } from 'mediabunny';
import { ensureAacEncoder } from './codecs';
import { createAdaptiveOutputTarget } from './io';
import { canStreamCopy } from './quality';
import { limitSample, requireDuration } from './media-plans';
import { runMediabunnyConversion } from './processor';
import type { MediaProbeInfo, ProcessResult, ReplaceAudioOptions } from './types';

export async function runMusicMix(file: File, probe: MediaProbeInfo, options: ReplaceAudioOptions, onProgress?: (p: number) => void): Promise<ProcessResult> {
  if (!options.audioFile) throw new Error('Choose an audio file first.');
  const started = performance.now();
  const duration = requireDuration(probe.duration);
  await ensureAacEncoder();
  const context = new AudioContext();
  let music: AudioBuffer;
  try { music = await context.decodeAudioData(await options.audioFile.arrayBuffer()); }
  finally { await context.close(); }
  const copyVideo = canStreamCopy({ sourceVideoCodec: probe.videoCodec, sourceAudioCodec: null, targetContainer: 'mp4', requiresPixelModification: false, discardAudio: true }).allowed;
  let videoFile = file;
  if (!copyVideo) {
    const compatible = await runMediabunnyConversion({ file, tracks: 'primary', outputFormat: new Mp4OutputFormat(), mimeType: 'video/mp4', outFileName: 'compatible.mp4', video: { codec: 'avc', forceTranscode: true }, audio: { discard: true }, usedStreamCopy: false, engineLabel: 'Video compatibility conversion', onProgress: p => onProgress?.(p * 0.25) });
    videoFile = new File([compatible.blob], 'compatible.mp4');
  }
  const videoInput = new Input({ source: new BlobSource(videoFile), formats: ALL_FORMATS });
  const audioInput = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const handle = await createAdaptiveOutputTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: handle.target });
  let iterator: AsyncIterator<{ buffer: AudioBuffer; timestamp: number }> | undefined;
  try {
    const video = await videoInput.getPrimaryVideoTrack();
    if (!video?.codec) throw new Error('No supported video track found.');
    const decoderConfig = await video.getDecoderConfig();
    if (!decoderConfig) throw new Error('Could not read the source video configuration.');
    const videoSource = new EncodedVideoPacketSource(video.codec);
    output.addVideoTrack(videoSource, { decoderConfig, transformationMatrix: await video.getTransformationMatrix() });
    const original = options.keepOriginalAudio ? await audioInput.getPrimaryAudioTrack() : null;
    const sampleRate = original?.sampleRate || music.sampleRate;
    const channels = Math.min(2, Math.max(original?.numberOfChannels || 1, music.numberOfChannels));
    const audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 192_000 });
    output.addAudioTrack(audioSource);
    await output.start();
    for await (const packet of new EncodedPacketSink(video).packets()) {
      await videoSource.add(packet, { decoderConfig });
      onProgress?.(0.25 + Math.min(0.15, Math.max(0, packet.timestamp) / duration * 0.15));
    }
    videoSource.close();
    iterator = original ? new AudioBufferSink(original).buffers()[Symbol.asyncIterator]() : undefined;
    let current = iterator ? await iterator.next() : undefined;
    const totalSamples = Math.round(duration * sampleRate);
    const blockSize = Math.round(sampleRate / 2);
    const musicGain = Math.max(0, Math.min(2, options.musicVolume / 100));
    const originalGain = Math.max(0, Math.min(2, (options.originalVolume ?? 100) / 100));
    const fadeSec = Math.max(0, options.fadeSec ?? 0);
    const offset = Math.max(0, options.offsetSec ?? 0);
    for (let start = 0; start < totalSamples; start += blockSize) {
      const length = Math.min(blockSize, totalSamples - start);
      const buffer = new AudioBuffer({ length, numberOfChannels: channels, sampleRate });
      for (let i = 0; i < length; i++) {
        const t = (start + i) / sampleRate;
        while (current && !current.done && current.value.timestamp + current.value.buffer.duration <= t) current = await iterator!.next();
        const source = current && !current.done ? current.value : null;
        const sourceIndex = source ? Math.floor((t - source.timestamp) * source.buffer.sampleRate) : -1;
        const musicTime = t - offset;
        const musicIndex = musicTime < 0 ? -1 : Math.floor(musicTime * music.sampleRate);
        const inMusic = musicIndex >= 0 && ((options.loopMusic ?? true) || musicIndex < music.length);
        const fade = fadeSec > 0 ? Math.max(0, Math.min(1, musicTime / fadeSec, (duration - t) / fadeSec)) : 1;
        for (let ch = 0; ch < channels; ch++) {
          const old = source && sourceIndex >= 0 && sourceIndex < source.buffer.length ? source.buffer.getChannelData(Math.min(ch, source.buffer.numberOfChannels - 1))[sourceIndex]! * originalGain : 0;
          const added = inMusic ? music.getChannelData(Math.min(ch, music.numberOfChannels - 1))[musicIndex % music.length]! * musicGain * fade : 0;
          buffer.getChannelData(ch)[i] = limitSample(old + added, true);
        }
      }
      await audioSource.add(buffer);
      onProgress?.(0.4 + (start + length) / totalSamples * 0.59);
    }
    audioSource.close();
    await output.finalize();
    const blob = await handle.finalize('video/mp4');
    onProgress?.(1);
    return { blob, fileName: file.name.replace(/\.[^.]+$/, '') + '-music.mp4', mimeType: 'video/mp4', sizeBytes: blob.size, durationSec: duration, elapsedMs: Math.round(performance.now() - started), usedStreamCopy: false, preservedVideo: copyVideo, engineLabel: copyVideo ? 'Original video copied · Audio mix' : 'H.264 video · Audio mix', summaryNote: `${options.keepOriginalAudio ? 'Mixed with original audio' : 'Replaced soundtrack'} · ${options.loopMusic === false ? 'Play music once' : 'Loop music'} · Primary tracks` };
  } catch (error) {
    await output.cancel().catch(() => {});
    await handle.cleanup();
    throw error;
  } finally {
    await iterator?.return?.();
    videoInput.dispose();
    audioInput.dispose();
  }
}
