import type { CircuitId } from "../circuits";

export function nightRace(id: CircuitId) {
  return id === "metro" || id === "lantern" || id === "abyss" || id === "caldera" || id === "orbit";
}

export function elevated(id: CircuitId) {
  return id === "metro" || id === "celestial" || id === "orbit" || id === "abyss";
}

export function openGallery(id: CircuitId) {
  return id === "bay" || id === "abyss" || id === "celestial" || id === "orbit" || id === "ruins";
}

export const horizonUV = {
  bay: [0.226, 0.37], mesa: [0.184, 0.51], metro: [0.165, 0.29],
  maple: [0.196, 0.34], frost: [0.21, 0.56], lantern: [0.16, 0.285],
  bayan: [0.175, 0.62], abyss: [0.125, 0.54], celestial: [0.268, 0.463],
  caldera: [0.206, 0.61], ruins: [0.191, 0.46], orbit: [0.313, 0.31],
};
