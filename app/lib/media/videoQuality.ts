import { videoSize } from "./formats.ts";

export const VIDEO_QUALITY = {
  high: { label: "High", hint: "Looks like the original", quality: 0.75 },
  medium: { label: "Good", hint: "Smaller, hard to tell apart", quality: 0.5 },
  small: { label: "Small", hint: "Details get lost", quality: 0.25 },
};
export type VideoQuality = keyof typeof VIDEO_QUALITY;

export const SHRINK = {
  light: { label: "Best look", hint: "A little smaller", share: 0.65, density: 0.12, sound: 160000 },
  medium: { label: "Balanced", hint: "Good for most videos", share: 0.4, density: 0.09, sound: 128000 },
  strong: { label: "Smallest", hint: "You will see a difference", share: 0.2, density: 0.06, sound: 64000 },
};
export type Shrink = keyof typeof SHRINK;

type Original = { size: number; duration: number; width: number; height: number; hasSound: boolean };
const SIDES = [Infinity, 1080, 720, 480];
/** With fewer bits than this for each point, a smaller picture looks better. */
const LEAST = 0.06;

/**
 * How a video gets smaller: never more bits than a share of the original, or than its new size needs.
 * Without a wish for the short side, the picture gets as small as it must to still look good.
 */
export function planShrink({ size, duration, width, height, hasSound }: Original, level: Shrink, shortSide: number | null) {
  const { share, density, sound } = SHRINK[level];
  const allowed = Math.max(60000, ((size * 8) / duration) * share - (hasSound ? sound : 0));
  const pointsOf = (picture: { width: number; height: number }) => picture.width * picture.height * 30;
  const choices = (shortSide ? [shortSide] : SIDES).map((side) => videoSize({ width, height }, side));
  const picture = choices.find((choice) => allowed / pointsOf(choice) >= LEAST) ?? choices.at(-1)!;
  const bitrate = Math.round(Math.min(allowed, pointsOf(picture) * density));
  return { ...picture, bitrate, sound, expected: ((bitrate + (hasSound ? sound : 0)) * duration) / 8 };
}
