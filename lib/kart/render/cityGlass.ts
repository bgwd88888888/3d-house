import { BoxGeometry, MeshBasicMaterial, RepeatWrapping } from "three";
import { canvasMap, randomSource } from "./geometry";

// Keep room proportions constant on towers of different heights. Parts
// bakes the adjusted UVs before the next tower reuses this source box.
export function cityGlass() {
  const random = randomSource(61);
  const map = canvasMap(512, 1024, c => {
    const dark = ["#1b193b", "#161939", "#1b2847", "#2a2754"];
    const lit = ["#79c8f0", "#ffc184", "#a49bd5", "#f8ecbd", "#7799db"];
    c.fillStyle = "#0b1330";
    c.fillRect(0, 0, 512, 1024);
    for (let y = 0; y < 1024; y += 32) {
      let color = dark[0], curtain = false;
      for (let x = 0; x < 512; x += 32) {
        if (!x || random() < .48) {
          const palette = random() < .37 ? lit : dark;
          color = palette[Math.floor(random() * palette.length)];
          curtain = random() < .34;
        }
        c.fillStyle = color;
        c.fillRect(x + 1, y + 2, 30, 25);
        c.fillStyle = "#0b103c95";
        c.fillRect(x + 1, y + 2, 30, 5);
        c.fillRect(x + 1, y + 21, 30, 6);
        if (curtain) {
          for (let j = 0; j < 4; j++) c.fillRect(x + 3, y + 6 + j * 4, 27, 2);
        } else {
          c.fillRect(x + 15, y + 5, 2, 21);
          c.fillRect(x + 3, y + 15, 3 + random() * 4, 9);
          c.fillStyle = "#fcffffb5";
          c.fillRect(x + 5, y + 7, 20, 2);
        }
        c.fillStyle = "#a3cfff64";
        c.fillRect(x + 1, y + 2, 1, 26);
        c.fillRect(x, y + 28, 32, 1);
      }
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  const material = new MeshBasicMaterial({ map, vertexColors: true });
  material.onBeforeCompile = shader => {
    const varyings = "varying vec3 glassPoint, glassNormal;\n";
    shader.vertexShader = varyings + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      glassPoint = position;
      glassNormal = normal;
    `);
    shader.fragmentShader = varyings + shader.fragmentShader.replace("#include <map_fragment>", `
      #include <map_fragment>
      vec3 ray = normalize(glassPoint - cameraPosition);
      vec3 mirror = reflect(ray, glassNormal);
      float edge = 1. - abs(dot(ray,glassNormal));
      float angle = dot(mirror.xz,vec2(.64,.77)) + mirror.y*.21;
      float shaft = 1.-smoothstep(.024,.21,abs(angle-.32));
      vec3 sky = mix(vec3(.028,.018,.18),vec3(.19,.039,.27),smoothstep(-.6,.85,mirror.y));
      vec3 beam = mix(vec3(.37,.026,.28),vec3(.012,.3,.49),smoothstep(-.13,.18,mirror.x));
      diffuseColor.rgb += (sky + beam * shaft) * (.27 + edge * edge);
    `);
  };

  const shell = new BoxGeometry();
  const { uv } = shell.attributes;
  const base = uv.clone();
  function facade(width: number, height: number, block: number) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (base.getX(i) * Math.round(width * .52) + block * 3) / 16,
        (base.getY(i) * Math.round(height * .28) + block * 7) / 32);
    }
    return shell;
  }
  return { facade, material };
}
