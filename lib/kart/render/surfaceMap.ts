import { RepeatWrapping, SRGBColorSpace, Texture } from "three";
import type { CircuitId } from "../circuits";

type Surface = CircuitId | "basalt" | "panels" | "twill" | "honeycomb" | "clouds" | "woodland";

export function surfaceMap(name: Surface, fallback: Texture | number = 255, directory: "surfaces" | "skies" = "surfaces") {
  const map = typeof fallback === "number" ? new Texture(
    new ImageData(new Uint8ClampedArray([fallback, fallback, fallback, 255]), 1, 1),
  ) : fallback;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  const image = new Image();
  const cancel = () => { image.onload = image.onerror = null; };
  map.addEventListener("dispose", cancel);
  image.onload = () => {
    map.removeEventListener("dispose", cancel);
    // The GPU storage allocated for the placeholder has immutable dimensions.
    map.dispose();
    map.image = image;
    map.needsUpdate = true;
    cancel();
  };
  image.onerror = cancel;
  image.decoding = "async";
  image.src = `/games/kart/${directory}/${name}.webp`;
  return map;
}
