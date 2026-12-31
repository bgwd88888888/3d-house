import { RepeatWrapping, SRGBColorSpace, Texture } from "three";
import type { CircuitId } from "../circuits";
import type { Track } from "../track";

type Surface = CircuitId | "basalt" | "panels" | "twill" | "honeycomb" | "clouds" | "woodland" | "spectators";

export function surfaceMap(name: Surface, fallback: Texture | number = 255, directory: "surfaces" | "skies" | "grounds" = "surfaces",
  release?: () => void) {
  const map = typeof fallback === "number" ? new Texture(
    new ImageData(new Uint8ClampedArray([fallback, fallback, fallback, 255]), 1, 1),
  ) : fallback;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  const image = new Image();
  const cancel = () => { image.onload = image.onerror = null; };
  const dispose = () => { cancel(); release?.(); };
  map.addEventListener("dispose", dispose);
  image.onload = () => {
    map.removeEventListener("dispose", dispose);
    // The GPU storage allocated for the placeholder has immutable dimensions.
    map.dispose();
    if (release) map.addEventListener("dispose", release);
    map.image = image;
    map.needsUpdate = true;
    cancel();
  };
  image.onerror = cancel;
  image.decoding = "async";
  image.src = `/games/kart/${directory}/${name}.webp`;
  return map;
}

// The shoulder and the surrounding terrain are built together and disposed
// with the same scene. Share their sampler, including the initial placeholder.
const grounds = new WeakMap<Track, Texture>();

export function groundMap(track: Track) {
  const existing = grounds.get(track);
  if (existing) return existing;
  const texture = surfaceMap(track.circuit.id, 212, "grounds", () => {
    if (grounds.get(track) === texture) grounds.delete(track);
  });
  texture.anisotropy = 4;
  grounds.set(track, texture);
  return texture;
}
