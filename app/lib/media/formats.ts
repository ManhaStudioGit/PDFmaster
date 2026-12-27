export type VideoFormat = "mp4" | "webm";
export type SoundFormat = "mp3" | "m4a" | "wav" | "flac" | "ogg";
/** The quality of moving pictures: a level from 0 to 1, or bits for each second. */
export type Encoding = { quality: number } | { bitrate: number };

export const SOUND_FORMATS: Record<SoundFormat, { name: string; hint: string; /** Has a quality to choose. */ lossy: boolean }> = {
  mp3: { name: "MP3", hint: "Plays everywhere", lossy: true },
  m4a: { name: "AAC", hint: "Small, good for phones (.m4a)", lossy: true },
  wav: { name: "WAV", hint: "Full quality, large files", lossy: false },
  flac: { name: "FLAC", hint: "Full quality, about half the size", lossy: false },
  ogg: { name: "Opus", hint: "The smallest, for newer programs (.ogg)", lossy: true },
};

export const SOUND_QUALITY = {
  high: { label: "High", bitrate: 320000 },
  good: { label: "Good", bitrate: 192000 },
  small: { label: "Small", bitrate: 96000 },
};
export type SoundQuality = keyof typeof SOUND_QUALITY;

/** The usual file kind for a video that should stay as it is. */
export const sameVideo = (file: File): VideoFormat => (/\.(webm|mkv)$/i.test(file.name) || file.type === "video/webm" ? "webm" : "mp4");

/** Bytes that a file will have, from its length in seconds. */
export function soundSize(format: SoundFormat, seconds: number, bitrate: number, { channels, sampleRate }: { channels: number; sampleRate: number }) {
  if (format === "wav") return seconds * sampleRate * channels * 2;
  // How much FLAC saves depends on the sound. Half is usual.
  if (format === "flac") return seconds * sampleRate * channels;
  return (seconds * bitrate) / 8;
}

const twoDigits = (value: number) => `${value}`.padStart(2, "0");

/** 72.4 becomes "1:12". With `exact` it becomes "1:12.4". */
export function clock(seconds: number, exact = false) {
  const whole = exact ? Math.round(seconds * 10) : Math.round(seconds) * 10;
  const [hours, minutes, rest] = [Math.floor(whole / 36000), Math.floor(whole / 600) % 60, (whole % 600) / 10];
  const last = `${twoDigits(Math.floor(rest))}${exact ? `.${Math.round((rest % 1) * 10)}` : ""}`;
  return hours ? `${hours}:${twoDigits(minutes)}:${last}` : `${minutes}:${last}`;
}

/** Reads "1:12.4", "72.4" or "1:01:12". Null when it isn't a time. */
export function readClock(text: string) {
  const match = /^(?:(?:(\d+):)?(\d{1,3}):)?(\d+(?:[.,]\d*)?)$/.exec(text.trim());
  if (!match) return null;
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3].replace(",", "."));
}

/** The largest size with this height that keeps the shape. Both sides are even, which videos need. */
export function videoSize({ width, height }: { width: number; height: number }, shortSide: number) {
  const scale = Math.min(1, shortSide / Math.min(width, height));
  return { width: even(width * scale), height: even(height * scale) };
}
export const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);
