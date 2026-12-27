"use client";

/**
 * 墙上的字画：游廊里的十一幅立轴、影壁心的水墨山水、月洞门上的砖匾题名。
 *
 * 原画都是公有领域作品。立轴连同装裱画进一张图集，十一幅只用一次绘制；
 * 影壁与砖匾用正片叠底，只把墨色染到墙面上，灰皮和砖的光影仍由墙体材质负责。
 */
import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Assembly } from "@/components/courtyard/CourtyardMaterials";
import { seeded } from "@/lib/cottage/random";
import { Builder, type Rgb } from "@/lib/courtyard/builder";
import { GALLERY_WALL_Z, walledBayCenters } from "@/lib/courtyard/gallery";
import { GALLERIES, SCREEN_WALL, WALLS } from "@/lib/courtyard/layout";
import { GATE_PLAQUE, SCREEN_PANEL } from "@/lib/courtyard/walls";

const paintingUrl = (id: number) => `/textures/wall-mural/guohua-${String(id).padStart(2, "0")}.jpg`;
const MURAL_URL = "/textures/wall-mural/shanshui.png";

/** 每间挂的画，按画幅宽窄配对；自垂花门向外隔间悬挂，中间两间留给什锦窗。《早春图》最阔，独占一间。 */
const HANGING: readonly { side: 1 | -1; bay: number; ids: readonly number[] }[] = [
  { side: -1, bay: 0, ids: [1, 5] }, { side: -1, bay: 2, ids: [2, 3] }, { side: -1, bay: 4, ids: [4, 8] },
  { side: 1, bay: 0, ids: [6] }, { side: 1, bay: 2, ids: [10, 11] }, { side: 1, bay: 4, ids: [7, 9] },
];
const PAINTING_IDS = HANGING.flatMap(({ ids }) => ids);
const PAINTING_URLS = PAINTING_IDS.map(paintingUrl);

/** 立轴尺寸（米）：画心等高，天头略长于地头。 */
const SCROLL = { height: 1.16, art: 0.84, top: 0.19, side: 0.045, centreY: 1.86, frame: 0.02 } as const;
const PAIR_GAP = 0.56;
const ATLAS = { width: 2304, height: 2048, row: 1012 } as const;
const PX = ATLAS.row / SCROLL.height;

type Sheet = { x: number; width: number; u0: number; v0: number; u1: number; v1: number };

function canvas2d(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("浏览器不支持二维画布");
  return context;
}

function canvasTexture(context: CanvasRenderingContext2D, anisotropy: number): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(context.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

/** 绫边、局条与画心；绫子的底色每幅略有不同。 */
function drawScroll(context: CanvasRenderingContext2D, art: HTMLImageElement, x: number, y: number, width: number, seed: number) {
  const random = seeded(seed * 97 + 5);
  const [w, h] = [width * PX, SCROLL.height * PX];
  // 天头地头用深一色的绫，两侧与隔水浅些。
  const [deep, pale] = ([["#98a19c", "#c2bba4"], ["#a69c80", "#cabfa2"], ["#8f9a8c", "#bdb79c"], ["#a0937e", "#c6bca6"]] as const)[seed % 4];
  context.fillStyle = deep;
  context.fillRect(x, y, w, h);
  context.fillStyle = pale;
  context.fillRect(x, y + (SCROLL.top - 0.05) * PX, w, (SCROLL.art + 0.09) * PX);
  // 绫面的暗花与经纬：极淡，只在近处看得出不是纯色。
  for (let i = 0; i < 260; i += 1) {
    const light = random() > 0.5;
    context.fillStyle = light ? "rgba(255,250,232,0.05)" : "rgba(70,56,34,0.05)";
    const r = 5 + random() * 13;
    context.beginPath();
    context.ellipse(x + random() * w, y + random() * h, r, r * 0.45, random() * 3, 0, Math.PI * 2);
    context.fill();
  }
  const [ax, ay] = [x + SCROLL.side * PX, y + SCROLL.top * PX];
  const [aw, ah] = [w - SCROLL.side * 2 * PX, SCROLL.art * PX];
  context.fillStyle = "#d9cfb4";
  context.fillRect(ax - 7, ay - 7, aw + 14, ah + 14);
  context.drawImage(art, ax, ay, aw, ah);
  // 天头垂下的两条惊燕。
  context.fillStyle = "rgba(216,205,176,0.75)";
  for (const f of [0.34, 0.66]) context.fillRect(x + w * f - 7, y, 14, (SCROLL.top - 0.05) * PX);
  // 陈年纸绢：整幅泛黄，四边与边角更深。
  context.save();
  context.beginPath();
  context.rect(x, y, w, h);
  context.clip();
  context.globalCompositeOperation = "multiply";
  context.fillStyle = "#f5eddb";
  context.fillRect(x, y, w, h);
  const shade = context.createRadialGradient(x + w / 2, y + h / 2, h * 0.2, x + w / 2, y + h / 2, h * 0.62);
  shade.addColorStop(0, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(150,122,82,0.4)");
  context.fillStyle = shade;
  context.fillRect(x, y, w, h);
  context.restore();
}

/** 把十一幅立轴排成两行，并算出各自在墙上的位置。 */
function composeScrolls(arts: readonly HTMLImageElement[]) {
  const context = canvas2d(ATLAS.width, ATLAS.height);
  context.fillStyle = "#a49a80";
  context.fillRect(0, 0, ATLAS.width, ATLAS.height);
  const cursor = [4, 4];
  const sheets = arts.map((art, i): Omit<Sheet, "x"> => {
    const width = (SCROLL.art * art.naturalWidth) / art.naturalHeight + SCROLL.side * 2;
    const row = cursor[0] <= cursor[1] ? 0 : 1;
    const [x, y] = [cursor[row], row * (ATLAS.row + 12)];
    cursor[row] += width * PX + 8;
    drawScroll(context, art, x, y, width, PAINTING_IDS[i]);
    return { width, u0: x / ATLAS.width, u1: (x + width * PX) / ATLAS.width, v0: 1 - (y + ATLAS.row) / ATLAS.height, v1: 1 - y / ATLAS.height };
  });
  let next = 0;
  const placed = HANGING.flatMap(({ side, bay, ids }) => {
    const run = GALLERIES.find((item) => item.walled && Math.sign(item.points[0][0]) === side);
    const centre = run ? walledBayCenters(run)[bay] : 0;
    return ids.map((_, i): Sheet => {
      const sheet = sheets[next];
      next += 1;
      return { ...sheet, x: centre + (i - (ids.length - 1) / 2) * PAIR_GAP * 2 };
    });
  });
  return { context, sheets: placed };
}

/** 朝北的画面：局部 +x 指向西。 */
function sheetGeometry(sheets: readonly Sheet[]): THREE.BufferGeometry {
  const parts = sheets.map(({ x, width, u0, u1, v0, v1 }) => {
    const plane = new THREE.PlaneGeometry(width, SCROLL.height);
    const uv = plane.getAttribute("uv");
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    return plane.rotateY(Math.PI).translate(x, SCROLL.centreY, GALLERY_WALL_Z - 0.022);
  });
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

const FRAME_WOOD: Rgb = [0.045, 0.024, 0.014];

/** 细木框、背板与挂钉。 */
function buildFrames(sheets: readonly Sheet[]) {
  const b = new Builder();
  const { frame, height, centreY } = SCROLL;
  const z = GALLERY_WALL_Z - 0.018;
  for (const { x, width } of sheets) {
    const [w, h] = [width + frame * 2, height + frame * 2];
    for (const s of [-1, 1]) {
      b.box("paint", w, frame, 0.034, x, centreY + s * (h - frame) / 2, z, FRAME_WOOD);
      b.box("paint", frame, height, 0.034, x + s * (w - frame) / 2, centreY, z, FRAME_WOOD, "tu");
    }
    const hook = centreY + h / 2 + 0.1;
    for (const s of [-1, 1]) b.beam("paint", [x + s * w * 0.3, centreY + h / 2, z - 0.006], [x, hook, z - 0.006], 0.004, 0.004, FRAME_WOOD);
    b.box("metal", 0.012, 0.012, 0.03, x, hook, z, [0.12, 0.12, 0.12]);
  }
  return b;
}

function GalleryScrolls() {
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());
  const arts = useLoader(THREE.ImageLoader, PAINTING_URLS);
  const { geometry, material, frames } = useMemo(() => {
    const { context, sheets } = composeScrolls(arts);
    const map = canvasTexture(context, anisotropy);
    return {
      geometry: sheetGeometry(sheets),
      // 画挂在背阴的廊墙上，全靠地面与天空的反光照亮，略加强才看得清笔墨。
      material: new THREE.MeshStandardMaterial({ map, roughness: 0.94, envMapIntensity: 1.7 }),
      frames: () => buildFrames(sheets),
    };
  }, [anisotropy, arts]);
  useEffect(() => () => {
    geometry.dispose();
    material.map?.dispose();
    material.dispose();
  }, [geometry, material]);
  return (
    <>
      <mesh geometry={geometry} material={material} receiveShadow />
      <Assembly build={frames} castShadow={false} />
    </>
  );
}

/** 正片叠底：白处透出墙面，墨处把墙面染深。 */
const inkMaterial = (map: THREE.Texture) => new THREE.MeshBasicMaterial({
  map, transparent: true, premultipliedAlpha: true, blending: THREE.MultiplyBlending, depthWrite: false, toneMapped: false,
});

const MURAL = { width: 2048, height: Math.round((2048 * (SCREEN_PANEL.y1 - SCREEN_PANEL.y0)) / (SCREEN_PANEL.x * 2)) } as const;

type Crop = { sy: number; sh: number; x: number; y: number; scale: number; strength: number };
/** 原画为竖幅：取其溪桥近景居左、云中远峰居右，隔着留白接成横披。 */
const CROPS: readonly Crop[] = [
  { sy: 0.545, sh: 0.425, x: 40, y: 0, scale: 0.98, strength: 0.95 },
  { sy: 0.06, sh: 0.34, x: 1010, y: 26, scale: 0.98, strength: 0.62 },
];

function composeMural(art: HTMLImageElement): CanvasRenderingContext2D {
  const { width, height } = MURAL;
  const target = canvas2d(width, height);
  const out = target.createImageData(width, height);
  out.data.fill(255);
  for (const crop of CROPS) {
    const layer = canvas2d(width, height);
    const [sw, sh] = [art.naturalWidth, art.naturalHeight * crop.sh];
    const [w, h] = [sw * crop.scale, sh * crop.scale];
    layer.drawImage(art, 0, art.naturalHeight * crop.sy, sw, sh, crop.x, crop.y, w, h);
    const { data } = layer.getImageData(0, 0, width, height);
    for (let y = 0; y < height; y += 1) {
      const v = (y - crop.y) / h;
      if (v < 0 || v > 1) continue;
      for (let x = Math.max(0, Math.floor(crop.x)); x < Math.min(width, crop.x + w); x += 1) {
        const u = (x - crop.x) / w;
        const i = (y * width + x) * 4;
        const fade = Math.min(1, u / 0.16, (1 - u) / 0.3) * Math.min(1, v / 0.22, (1 - v) / 0.16);
        // 以画纸的底色为白，只留下比纸深的墨。
        const ink = Math.max(0, 0.93 - (0.3 * data[i] + 0.55 * data[i + 1] + 0.15 * data[i + 2]) / 232);
        const keep = 1 - Math.min(1, ink * 1.12) * Math.max(0, fade) ** 0.8 * crop.strength;
        out.data[i] *= keep;
        out.data[i + 1] *= keep ** 0.985;
        out.data[i + 2] *= keep ** 0.95;
      }
    }
  }
  target.putImageData(out, 0, 0);
  return target;
}

function ScreenMural() {
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());
  const art = useLoader(THREE.ImageLoader, MURAL_URL);
  const material = useMemo(() => inkMaterial(canvasTexture(composeMural(art), anisotropy)), [anisotropy, art]);
  useEffect(() => () => {
    material.map?.dispose();
    material.dispose();
  }, [material]);
  const { x, y0, y1, z } = SCREEN_PANEL;
  return (
    <mesh material={material} position={[SCREEN_WALL.x, (y0 + y1) / 2, SCREEN_WALL.z + z + 0.004]}>
      <planeGeometry args={[x * 2, y1 - y0]} />
    </mesh>
  );
}

/** 每座角门南北两面各题一额。 */
const GATE_NAMES = ["通幽", "延爽", "入勝", "步月", "攬翠", "涵碧", "漱芳", "聽松"] as const;
const PLAQUE_CELL = { width: 512, height: 176 } as const;

function drawGateNames(): CanvasRenderingContext2D {
  const { width: w, height: h } = PLAQUE_CELL;
  const context = canvas2d(w * 2, h * 4);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, w * 2, h * 4);
  context.font = `600 ${h * 0.74}px "Kaiti SC", STKaiti, KaiTi, "Songti SC", serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  GATE_NAMES.forEach((name, i) => {
    const [x, y] = [(i % 2) * w, Math.floor(i / 2) * h];
    // 匾额自右向左读。
    [...name].forEach((letter, k) => {
      const at = [x + w * (k ? 0.29 : 0.71), y + h * 0.53] as const;
      context.fillStyle = "rgba(0,0,0,0.3)";
      context.fillText(letter, at[0] - 2.5, at[1] - 3);
      context.fillStyle = "#23392f";
      context.fillText(letter, ...at);
    });
  });
  return context;
}

function plaqueGeometry(): THREE.BufferGeometry {
  const { width, height, y, out } = GATE_PLAQUE;
  const faces = WALLS.filter((wall) => wall.moonGate !== undefined).flatMap((wall) => [1, -1].map((side) => ({ wall, side })));
  const planes = faces.map(({ wall, side }, i) => {
    const plane = new THREE.PlaneGeometry(width, height);
    const uv = plane.getAttribute("uv");
    for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((i % 2) + uv.getX(k)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(k)) / 4);
    const x = wall.from[0] + Math.sign(wall.to[0] - wall.from[0]) * (wall.moonGate ?? 0);
    return plane.rotateY(side > 0 ? 0 : Math.PI).translate(x, y, wall.from[1] + side * (wall.thickness / 2 + out + 0.003));
  });
  const merged = mergeGeometries(planes);
  for (const plane of planes) plane.dispose();
  return merged;
}

function GateNames() {
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());
  const geometry = useMemo(() => plaqueGeometry(), []);
  const material = useMemo(() => inkMaterial(canvasTexture(drawGateNames(), anisotropy)), [anisotropy]);
  useEffect(() => () => {
    geometry.dispose();
    material.map?.dispose();
    material.dispose();
  }, [geometry, material]);
  return <mesh geometry={geometry} material={material} />;
}

export function CourtyardPaintings() {
  return (
    <>
      <GalleryScrolls />
      <ScreenMural />
      <GateNames />
    </>
  );
}
