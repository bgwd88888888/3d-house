import { DoubleSide, MeshLambertMaterial, RepeatWrapping } from "three";
import type { Track } from "../track";
import { canvasMap, randomSource } from "./geometry";
import { groundMap, surfaceMap } from "./surfaceMap";
import { openGallery } from "./themes";

// Across the strip is wall height, along it is tunnel length. The beams
// repeat independently of the lights and the finer wood or metal grain.
function lining(wood: boolean, light: string) {
  const map = canvasMap(768, 1024, c => {
    const rand = randomSource(388);
    const pitch = wood ? 64 : 192;
    c.fillStyle = wood ? "#1e1521" : "#101628";
    c.fillRect(0, 0, 768, 1024);
    for (let x = 0; x < 768; x += pitch) {
      const grad = c.createLinearGradient(x, 0, x + pitch, 0);
      grad.addColorStop(0, wood ? "#422634" : "#263146");
      grad.addColorStop(.075, wood ? "#c17a56" : "#9ab4cd");
      grad.addColorStop(.6, wood ? "#754031" : "#51668c");
      grad.addColorStop(1, wood ? "#62302a" : "#344361");
      c.fillStyle = grad;
      c.fillRect(x + 2, 0, pitch - 4, 1024);
      for (let i = 0; i < (wood ? 190 : 60); i++) {
        c.fillStyle = rand() < .6 ? "#1308212d" : "#fff4d527";
        c.fillRect(x + rand() * pitch, rand() * 1024, 1 + rand(), rand() * 273);
      }
    }
    for (let y = 0; y < 1024; y += 256) {
      c.fillStyle = "#03071270";
      c.fillRect(0, y, 768, 42);
      c.fillStyle = wood ? "#421729" : "#243045";
      c.fillRect(0, y, 768, 27);
      c.fillStyle = wood ? "#eba36c" : "#adb6ca";
      c.fillRect(0, y, 768, 4);
      for (let x = 32; x < 768; x += 128) {
        c.fillStyle = "#050e1c";
        c.fillRect(x, y + 9, 9, 10);
        c.fillStyle = "#bcc8d5";
        c.fillRect(x + 1, y + 9, 7, 5);
      }
      if (wood) continue;
      for (const x of [70, 677]) {
        c.fillStyle = "#101932";
        c.fillRect(x - 8, y + 52, 45, 183);
        c.fillStyle = light;
        c.fillRect(x, y + 62, 29, 162);
        c.fillStyle = "#fbffff";
        c.fillRect(x + 6, y + 62, 6, 162);
      }
    }
  });
  map.wrapT = RepeatWrapping;
  return map;
}

export function galleryWalls(track: Track, light: string) {
  const id = track.circuit.id;
  if (openGallery(id)) return new MeshLambertMaterial();
  if (id === "metro" || id === "lantern") {
    return new MeshLambertMaterial({
      map: lining(id === "lantern", light), side: DoubleSide,
      emissive: id === "lantern" ? "#220d0b" : "#0f0b2e",
    });
  }
  const colors = { frost: "#a6c5d9", mesa: "#c96c48", caldera: "#62434c", maple: "#976954", bayan: "#9c8875" };
  const color = colors[id];
  const rock = id === "bayan" || id === "maple" ? surfaceMap("basalt") : groundMap(track);
  const wall = new MeshLambertMaterial({ map: rock, color, side: DoubleSide });
  const lava = id === "caldera";
  wall.customProgramCacheKey = () => "gallery-" + id;
  wall.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
      #include <map_fragment>
      vec2 rockUv = vMapUv * vec2(${id === "mesa" ? "11., 2." : lava ? "4., 3." : "5., 3."});
      float grain = diffuseColor.g;
      rockUv.x += .22 * grain + .034 * sin(rockUv.y * 6.283);
      rockUv.y += floor(rockUv.x) * .5 + .15 * grain;
      vec2 dist = abs(fract(rockUv) - .5);
      float joint = max(dist.x, dist.y);
      float shade = .89 + .17 * fract(dot(floor(rockUv), vec2(.712,.337)));
      diffuseColor.rgb *= shade * (1.07 - .48 * smoothstep(.451, .499, joint));
      diffuseColor.rgb += .023 * (1. - smoothstep(.012, .043, abs(joint - .427)));
      ${id === "frost" ? `
        float drip = sin(75.4 * vMapUv.y + grain) * .03 + grain * .38;
        diffuseColor.rgb += vec3(.108,.163,.211) * smoothstep(.82, 1.18, vMapUv.x + drip);
      ` : ""}
      ${lava ? "diffuseColor.rgb += vec3(.86,.067,.004) * smoothstep(.46,.498,joint) * smoothstep(.51,.82,vMapUv.x);" : ""}
    `);
  };
  return wall;
}
