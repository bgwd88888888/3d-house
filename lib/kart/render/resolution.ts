import type { Quality } from "../settings";
import { clamp } from "../track";

const ULTRA_MIN_SCALE = 0.75;

// Preserve native Retina pixels. A small supersample also smooths fine trim on 1x screens.
export function renderRatio(width: number, height: number, dpr: number, racing: boolean, scale: number, quality: Quality = "auto", touch = false) {
  const pixels = width * height;
  if (quality === "performance") return Math.min(Math.max(1, dpr), 1.25, Math.sqrt(2100000 / pixels));
  if (quality === "ultra") {
    const full = Math.min(Math.max(2.25, dpr), 3, Math.sqrt((touch ? 4200000 : 9600000) / pixels));
    if (!touch || !racing || full <= 1) return full;
    return Math.max(1, full * clamp(scale, ULTRA_MIN_SCALE, 1));
  }
  if (quality === "high") return Math.min(Math.max(2, dpr), 2.5, Math.sqrt(8400000 / pixels));
  const budget = touch ? (racing ? 1650000 : 2600000) : (racing ? 6400000 : 8400000);
  const preferred = Math.min(Math.max(dpr, racing ? 1.25 : 1.5), touch && racing ? 2 : 2.5);
  const full = Math.min(preferred, Math.sqrt(budget / pixels));
  if (!racing) return full;
  // Respect the frame budget on slow devices without downscaling a 1080p display below 1x.
  return Math.max(Math.min(1, full, Math.sqrt(2100000 / pixels)), full * scale);
}

// Some mobile browsers already deliver a 33 ms animation clock in the garage.
// Ignore the extra callbacks a tap can trigger before the next refresh.
export const CADENCE_WINDOW = 24;
export function garageCadence(samples: number, dt: number) {
  if (dt < 0.007) return samples;
  return dt >= 0.027 && dt <= 0.04 ? Math.min(samples + 1, CADENCE_WINDOW) : 0;
}

// Respond to sustained drops quickly and require a longer stable run to raise resolution.
export function raceScale(scale: number, frames: number, seconds: number, lateFrames = frames, slowClock = false, quality: Quality = "auto") {
  if (seconds < 0.85) return;
  const rate = frames / seconds;
  const paced = slowClock && rate >= 29 && rate <= 31;
  // Mobile ultra keeps the long sightline and changes only the drawing buffer.
  // Require several clean seconds before spending the recovered headroom.
  if (quality === "ultra") {
    if (rate < 56 && !(paced && lateFrames <= frames * 0.05)) {
      return Math.max(ULTRA_MIN_SCALE, scale - (rate < 48 ? 0.125 : 0.075));
    }
    if (seconds >= 4) return rate >= 59 ? Math.min(1, scale + 0.05) : scale;
    return;
  }
  // Some browsers schedule a steady frame every 20 ms. Distinguish that
  // cadence from a 60 Hz display missing a refresh every few frames.
  const steady = (rate >= 47 || paced) && lateFrames <= frames * 0.05;
  if (rate < 50 && !steady) return Math.max(0.6, scale - (rate < 39 ? 0.2 : 0.1));
  if (seconds >= 2.6) return rate > 58 || steady && (rate >= 48 || paced) ? Math.min(1, scale + 0.05) : scale;
}

// Scale the distance budget separately from the pixel budget. Never change
// the player's geometry or the manually selected high preset.
export function raceDetail(quality: Quality, touch: boolean, scale: number) {
  if (quality === "ultra") return 1.22;
  if (quality === "high") return 1;
  if (quality === "performance") return 0.56;
  return (touch ? 0.8 : 1) * (0.3 + scale * 0.7);
}

export function rivalRange(detail: number, height: number, fov: number) {
  const focalLength = height / (2 * Math.tan(fov * Math.PI / 360));
  return clamp(focalLength / 20, 20, 46) * detail;
}

// Fade the expensive screen pass out as the phone approaches its lowest
// resolution, keeping camera motion and the actual exhaust effects.
export function lensStrength(detail: number) {
  return clamp((detail - 0.64) / 0.14, 0, 1);
}
