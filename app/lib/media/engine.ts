import type { AudioSample, Input, OutputFormat, Rotation, VideoCodec } from "mediabunny";
import { ReadableError } from "../pdfErrors";
import type { Encoding, SoundFormat, VideoFormat } from "./formats.ts";

/** What is known about a video or a recording before the work starts. */
export type MediaInfo = {
  /** In seconds. */
  duration: number;
  /** The size it is shown at, after turning. */
  video: { width: number; height: number; codec: string | null } | null;
  sound: { channels: number; sampleRate: number } | null;
};

const NOT_MEDIA = "This file can't be opened. It may be damaged, or of a kind that browsers don't know, such as AVI or WMV.";

async function openInput(file: Blob) {
  const { ALL_FORMATS, BlobSource, Input } = await import("mediabunny");
  return new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
}

/** Runs some work on an open file and closes it afterwards. */
export async function withMedia<T>(file: Blob, work: (input: Input) => Promise<T>): Promise<T> {
  const input = await openInput(file);
  try {
    return await work(input);
  } finally {
    input.dispose();
  }
}

export const readMedia = (file: Blob) => withMedia(file, async (input): Promise<MediaInfo> => {
  if (!(await input.canRead())) throw new ReadableError(NOT_MEDIA);
  const [video, sound] = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()];
  if (!video && !sound) throw new ReadableError(NOT_MEDIA);
  return {
    duration: await input.computeDuration(),
    video: video && { width: await video.getDisplayWidth(), height: await video.getDisplayHeight(), codec: await video.getCodec() },
    sound: sound && { channels: await sound.getNumberOfChannels(), sampleRate: await sound.getSampleRate() },
  };
});

/** Browsers can't write some kinds of sound themselves. Those get a small program of their own. */
async function prepareSound(codec: string) {
  const { canEncodeAudio } = await import("mediabunny");
  if (codec === "mp3" && !(await canEncodeAudio("mp3"))) (await import("@mediabunny/mp3-encoder")).registerMp3Encoder();
  if (codec === "aac" && !(await canEncodeAudio("aac"))) (await import("@mediabunny/aac-encoder")).registerAacEncoder();
  if (codec === "flac" && !(await canEncodeAudio("flac"))) (await import("@mediabunny/flac-encoder")).registerFlacEncoder();
}

const VIDEO_CODECS: Record<VideoFormat, VideoCodec[]> = { mp4: ["avc", "hevc", "vp9", "av1"], webm: ["vp9", "vp8", "av1"] };

export type SoundOptions = {
  /** Bits for each second. Left out for formats that keep everything. */
  bitrate?: number;
  mono?: boolean;
  /** 1 leaves the loudness as it is. */
  gain?: number;
  sampleRate?: number;
  channels?: number;
};
export type VideoOptions = {
  encoding?: Encoding;
  width?: number;
  height?: number;
  fit?: "fill" | "contain" | "cover";
  /** Clockwise. */
  turn?: Rotation;
  flip?: boolean;
};
export type Job = {
  format: VideoFormat | SoundFormat;
  /** False leaves the pictures out. */
  video?: VideoOptions | false;
  /** False leaves the sound out. */
  sound?: SoundOptions | false;
  /** In seconds. */
  part?: { start: number; end: number };
};

/** Makes sound louder or quieter. */
function changeLoudness(sample: AudioSample, gain: number, Sample: typeof AudioSample) {
  const { numberOfChannels, numberOfFrames, sampleRate, timestamp } = sample;
  const data = new Float32Array(numberOfFrames * numberOfChannels);
  for (let channel = 0; channel < numberOfChannels; channel++) {
    sample.copyTo(data.subarray(channel * numberOfFrames, (channel + 1) * numberOfFrames), { planeIndex: channel, format: "f32-planar" });
  }
  for (let i = 0; i < data.length; i++) data[i] = Math.max(-1, Math.min(1, data[i] * gain));
  return new Sample({ data, format: "f32-planar", numberOfChannels, sampleRate, timestamp });
}

/**
 * Makes a new file from a video or recording. It runs in this browser.
 * What can be copied is copied, so it loses no quality and is done quickly.
 */
export async function convertMedia(file: Blob, job: Job, onProgress: (share: number) => void, signal?: AbortSignal): Promise<Blob> {
  const media = await import("mediabunny");
  const { AudioSample, BufferTarget, Conversion, Output, Quality } = media;
  const formats: Record<Job["format"], { make: () => OutputFormat; type: string; codec: "aac" | "opus" | "mp3" | "pcm-s16" | "flac" }> = {
    mp4: { make: () => new media.Mp4OutputFormat({ fastStart: "in-memory" }), type: "video/mp4", codec: "aac" },
    webm: { make: () => new media.WebMOutputFormat(), type: "video/webm", codec: "opus" },
    mp3: { make: () => new media.Mp3OutputFormat(), type: "audio/mpeg", codec: "mp3" },
    m4a: { make: () => new media.Mp4OutputFormat({ fastStart: "in-memory" }), type: "audio/mp4", codec: "aac" },
    wav: { make: () => new media.WavOutputFormat(), type: "audio/wav", codec: "pcm-s16" },
    flac: { make: () => new media.FlacOutputFormat(), type: "audio/flac", codec: "flac" },
    ogg: { make: () => new media.OggOutputFormat(), type: "audio/ogg", codec: "opus" },
  };
  const { make, type, codec } = formats[job.format];
  const { sound = {}, part } = job;
  const isVideo = job.format === "mp4" || job.format === "webm";
  const video = isVideo ? job.video ?? {} : false;
  if (sound) await prepareSound(codec);

  return withMedia(file, async (input) => {
    const target = new BufferTarget();
    const track = video && (await input.getPrimaryVideoTrack());
    const size = track && { width: video.width ?? await track.getDisplayWidth(), height: video.height ?? await track.getDisplayHeight() };
    // Without new wishes, pictures in a fitting format are only copied.
    const wanted = video && (video.encoding || video.width || video.fit) ? video : null;
    const quality = wanted && new Quality(wanted.encoding ?? { bitrate: 5_000_000 });
    const videoCodec = track && size && isVideo
      ? await media.getFirstEncodableVideoCodec(VIDEO_CODECS[job.format as VideoFormat], { ...size, ...(quality && { quality }) })
      : null;
    const conversion = await Conversion.init({
      input, output: new Output({ format: make(), target }), tracks: "primary", showWarnings: false, trim: part,
      // A copy can only start at certain frames. A cut has to be where the person made it.
      copy: part ? { boundaryTolerance: 0.02 } : undefined,
      // Names and places can be hidden in these.
      tags: {},
      video: video ? {
        width: video.width, height: video.height, fit: video.width && video.height ? video.fit ?? "contain" : undefined,
        rotate: video.turn, flip: video.flip, ...(quality && { quality, codec: videoCodec ?? undefined, forceTranscode: true, allowTransformationMetadata: false }),
      } : { discard: true },
      audio: sound ? {
        numberOfChannels: sound.mono ? 1 : sound.channels, sampleRate: sound.sampleRate,
        codec,
        ...(sound.bitrate && { quality: new Quality({ bitrate: sound.bitrate }) }),
        ...(sound.gain && sound.gain !== 1 && { process: (sample: AudioSample) => changeLoudness(sample, sound.gain!, AudioSample) }),
      } : { discard: true },
    });
    const lost = conversion.discardedTracks.filter(({ reason }) => reason !== "discarded_by_user" && !reason.startsWith("max_track"));
    const lostKind = lost.find(({ track }) => track.isVideoTrack() || track.isAudioTrack());
    if (!conversion.isValid || lostKind) {
      const part = lostKind?.track.isVideoTrack() ? "pictures" : "sound";
      throw new ReadableError(lostKind?.reason === "undecodable_source_codec" || lostKind?.reason === "unknown_source_codec"
        ? `This browser can't read the ${part} in this file. Try the newest Chrome, Edge or Safari.`
        : `This browser can't make the ${part} for this kind of file. Choose another format, or try the newest Chrome or Edge.`);
    }
    conversion.onProgress = (share) => onProgress(share);
    const cancel = () => void conversion.cancel();
    if (signal?.aborted) throw new Error("Stopped");
    signal?.addEventListener("abort", cancel);
    try {
      await conversion.execute();
    } finally {
      signal?.removeEventListener("abort", cancel);
    }
    return new Blob([target.buffer!], { type });
  });
}

/** Small pictures of moments that lie evenly over the whole length. */
export async function framesOf(file: Blob, count: number, height: number, onFrame: (index: number, url: string) => void, signal: AbortSignal) {
  const { CanvasSink } = await import("mediabunny");
  await withMedia(file, async (input) => {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) return;
    const duration = await track.computeDuration();
    const start = await track.getFirstTimestamp();
    const sink = new CanvasSink(track, { height, poolSize: 1 });
    const times = Array.from({ length: count }, (_, index) => start + ((index + 0.5) * (duration - start)) / count);
    let index = 0;
    for await (const frame of sink.canvasesAtTimestamps(times)) {
      if (signal.aborted) return;
      if (frame) onFrame(index, (frame.canvas as HTMLCanvasElement).toDataURL("image/jpeg", 0.7));
      index++;
    }
  });
}

/** How loud the sound is, in `count` steps from 0 to 1, and overall. */
export async function listen(file: Blob, count: number, signal?: AbortSignal) {
  const { AudioSampleSink } = await import("mediabunny");
  return withMedia(file, async (input) => {
    const track = await input.getPrimaryAudioTrack();
    const peaks = new Float32Array(count);
    if (!track || !(await track.canDecode())) return null;
    const duration = await input.computeDuration();
    const loud: number[] = [];
    let peak = 0;
    for await (const sample of new AudioSampleSink(track).samples()) {
      if (signal?.aborted) {
        sample.close();
        return null;
      }
      const data = new Float32Array(sample.numberOfFrames);
      sample.copyTo(data, { planeIndex: 0, format: "f32-planar" });
      let sum = 0;
      // Every fourth value is enough to see and measure how loud it is.
      for (let i = 0; i < data.length; i += 4) {
        const value = Math.abs(data[i]);
        sum += value * value;
        if (value > peak) peak = value;
        const step = Math.min(count - 1, Math.max(0, Math.floor(((sample.timestamp + i / sample.sampleRate) / duration) * count)));
        if (value > peaks[step]) peaks[step] = value;
      }
      loud.push(Math.sqrt(sum / Math.max(1, Math.ceil(data.length / 4))));
      sample.close();
    }
    // Pauses don't count, or a talk with long pauses would become too loud.
    const heard = loud.filter((value) => value > 0.003);
    const level = Math.sqrt(heard.reduce((sum, value) => sum + value * value, 0) / Math.max(1, heard.length));
    return { peaks: Array.from(peaks, (value) => (peak ? value / peak : 0)), peak, level };
  });
}

/** How much louder a recording has to be to sound as loud as others, without breaking up. */
export function gainFor({ peak, level }: { peak: number; level: number }) {
  if (level === 0) return 1;
  return Math.min(0.12 / level, 0.97 / peak);
}

type FrameOptions = { part: { start: number; end: number }; times?: number[]; /** Frames for each second. */ rate?: number; width?: number; height?: number };

/** Draws frames of a video, one after the other: at some times, or at a steady rate. */
export async function eachFrame(
  file: Blob, { part, times, rate = 1, width, height }: FrameOptions, onFrame: (canvas: HTMLCanvasElement, index: number, total: number) => Promise<void> | void, signal: AbortSignal,
) {
  const { CanvasSink } = await import("mediabunny");
  await withMedia(file, async (input) => {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new ReadableError("This browser can't read the pictures in this file. Try the newest Chrome, Edge or Safari.");
    const steps = times ?? Array.from({ length: Math.max(1, Math.round((part.end - part.start) * rate)) }, (_, index) => part.start + index / rate);
    const sink = new CanvasSink(track, { width, height, fit: width && height ? "fill" : undefined, poolSize: 1 });
    let index = 0;
    for await (const frame of sink.canvasesAtTimestamps(steps)) {
      if (signal.aborted) return;
      if (frame) await onFrame(frame.canvas as HTMLCanvasElement, index, steps.length);
      index++;
    }
  });
}
