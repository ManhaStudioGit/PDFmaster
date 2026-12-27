import { convertMedia, type SoundOptions } from "./engine";
import type { SoundFormat } from "./formats.ts";

const RATE = 44100;
const CHANNELS = 2;
const FRAME = CHANNELS * 2;

/** The first bytes of a WAV file with sound of this length. */
export function wavStart(length: number, sampleRate = RATE, channels = CHANNELS) {
  const bytes = new Uint8Array(44);
  const view = new DataView(bytes.buffer);
  const text = (at: number, letters: string) => bytes.set([...letters].map((letter) => letter.charCodeAt(0)), at);
  text(0, "RIFF");
  view.setUint32(4, length + 36, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, length, true);
  return bytes;
}

/** Finds the sound itself in a WAV file. */
export async function soundOfWav(wav: Blob) {
  const start = new DataView(await wav.slice(0, 4096).arrayBuffer());
  for (let at = 12; at + 8 <= start.byteLength;) {
    const size = start.getUint32(at + 4, true);
    if (start.getUint32(at) === 0x64617461) return wav.slice(at + 8, Math.min(wav.size, at + 8 + size));
    at += 8 + size + (size % 2);
  }
  throw new Error("The sound was not found.");
}

/** Puts recordings one after the other, with a pause between them. */
export async function joinSounds(
  files: { file: Blob; gain: number }[], pause: number, format: SoundFormat, options: SoundOptions, onProgress: (share: number) => void, signal: AbortSignal,
) {
  const parts: BlobPart[] = [];
  // Reading the files is most of the work.
  const share = 0.7 / files.length;
  for (const [index, { file, gain }] of files.entries()) {
    const wav = await convertMedia(file, { format: "wav", sound: { sampleRate: RATE, channels: CHANNELS, gain } }, (done) => onProgress((index + done) * share), signal);
    if (index > 0 && pause > 0) parts.push(new Uint8Array(Math.round(pause * RATE) * FRAME));
    parts.push(await soundOfWav(wav));
  }
  const sound = new Blob(parts);
  const whole = new Blob([wavStart(sound.size), sound], { type: "audio/wav" });
  return convertMedia(whole, { format, sound: options }, (done) => onProgress(0.7 + done * 0.3), signal);
}
