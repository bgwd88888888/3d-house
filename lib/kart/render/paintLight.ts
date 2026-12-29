import { Color, MeshPhysicalMaterial, Vector2, type Material } from "three";
import { lerp, wrap, type Track } from "../track";
import { nightRace } from "./themes";

const lamps = {
  bay: ["#8affff", "#fff5db"], mesa: ["#ff833b", "#fff7be"], metro: ["#ff3099", "#1afaff"],
  maple: ["#ffbe64", "#fff7dd"], frost: ["#23acff", "#c6ffff"], lantern: ["#ff5177", "#ffb746"],
  bayan: ["#ffd066", "#b2ffe8"], abyss: ["#238fff", "#57fffb"], celestial: ["#ffb055", "#ffffec"],
  caldera: ["#ff671f", "#ffb342"], ruins: ["#3cffcc", "#ffcd55"], orbit: ["#8940ff", "#33dbff"],
};

// Move a pair of light banks across the existing physical clearcoat. The
// environment map still supplies the broad reflection, without cube captures.
export function paintLight(paint: Material) {
  if (!(paint instanceof MeshPhysicalMaterial)) return;
  const left = new Color(), right = new Color(), sweep = new Vector2();
  paint.onBeforeCompile = shader => {
    shader.uniforms.leftBank = { value: left };
    shader.uniforms.rightBank = { value: right };
    shader.uniforms.sweep = { value: sweep };
    shader.fragmentShader = `uniform vec3 leftBank, rightBank;
      uniform vec2 sweep;
      ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
        vec3 ray = reflect(-geometryViewDir, normal);
        float u = ray.z * .41 + ray.y * .21 + vViewPosition.z * .029 + sweep.x;
        float band = abs(fract(u) - .5);
        float strip = 1. - smoothstep(.027,.094,band);
        float sheen = 1. - smoothstep(.08,.29,band);
        float edge = 1. - saturate(dot(normal, geometryViewDir));
        vec3 tint = mix(leftBank, rightBank, smoothstep(-.39,.39,ray.x));
        outgoingLight += tint * (.11 + edge * .54) * (strip + sheen * .28) * sweep.y;
        #include <opaque_fragment>
      `);
  };
  let cover = 0;
  return (track: Track, distance: number, shortcut: boolean, dt: number, racing: boolean) => {
    const id = track.circuit.id;
    const night = nightRace(id);
    const d = wrap(distance, track.length);
    const tunnel = !shortcut && track.inTunnel(d);
    cover = racing ? lerp(cover, +tunnel, 1 - Math.exp(-dt * 11)) : 0;
    const [a,b] = lamps[id];
    left.set(a);
    right.set(b);
    const spacing = id === "lantern" ? 21 : 30;
    const cycles = Math.round(track.length / spacing);
    sweep.set(d * cycles / track.length, racing ? (night ? 0.69 : 0.23) + cover * 0.47 : 0);
    paint.envMapIntensity = 1.49 - cover * 0.56;
  };
}
