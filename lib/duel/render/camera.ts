import { HEIGHT, WIDTH } from "../state";

// Tall viewports can frame the fighters more closely without cutting off a retreat.
export function frameDuel(left: number, right: number, height: number, reduce: boolean) {
  const distance = Math.abs(left - right);
  const focus = (left + right) / 2;
  const close = 1 + Math.max(0, 1 - distance / 840) * .09;
  const portrait = Math.min(height / HEIGHT, 1.6, WIDTH / (distance + 296));
  const zoom = reduce ? 1 : Math.max(close, portrait);
  const camera = Math.max(0, Math.min(WIDTH * (zoom - 1), focus * zoom - WIDTH / 2));
  const bleed = Math.max(0, height / HEIGHT - 1) * WIDTH / 2;
  return {zoom, camera, bleed};
}
