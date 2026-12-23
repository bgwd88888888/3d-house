/**
 * 小院的天气参数与大气模型。
 *
 * 太阳、天空、空气透视共用同一套物理系数：先在 CPU 上算出穿过大气后的日光颜色，
 * 再由着色器用相同系数积分天空，保证三种天气下的光色彼此一致。
 * 改动太阳角度或 haze 后，需同步 scripts/prepare-cottage-sky.py 并重新烘焙云层。
 */
import * as THREE from "three";
import type { WeatherKind } from "@/lib/weatherPresets";

export type CottageWeather = {
  /** 太阳高度角与方位角（度）；方位角 0 为 +Z，90 为 +X。 */
  sunElevation: number;
  sunAzimuth: number;
  /** 大气层顶日照强度；其余亮度都以它为基准。 */
  sunStrength: number;
  /** 云层挡住后仍到达地面的直射比例。 */
  directScale: number;
  haze: number;
  /** 每米消光系数，决定远山发白的速度。 */
  fogDensity: number;
  exposure: number;
  ambient: number;
  shadowSoftness: number;
  wind: number;
  lampsLit: boolean;
  saturation: number;
  /** 云层把空气透视的颜色压灰的程度。 */
  overcast: number;
};

export const COTTAGE_WEATHER: Record<WeatherKind, CottageWeather> = {
  sunny: {
    sunElevation: 37,
    sunAzimuth: 58,
    sunStrength: 13,
    directScale: 1,
    haze: 1,
    fogDensity: 0.00042,
    exposure: 0.78,
    ambient: 0.78,
    shadowSoftness: 2.2,
    wind: 1,
    lampsLit: false,
    saturation: 1.12,
    overcast: 0,
  },
  cloudy: {
    sunElevation: 48,
    sunAzimuth: 40,
    sunStrength: 13,
    directScale: 0.17,
    haze: 3.2,
    fogDensity: 0.00072,
    exposure: 0.86,
    ambient: 0.86,
    shadowSoftness: 7,
    wind: 1.7,
    lampsLit: false,
    saturation: 1.12,
    overcast: 0.88,
  },
  dusk: {
    sunElevation: 7,
    sunAzimuth: 66,
    sunStrength: 13,
    directScale: 1.15,
    haze: 1.7,
    fogDensity: 0.0008,
    exposure: 1.05,
    ambient: 1.15,
    shadowSoftness: 3,
    wind: 0.55,
    lampsLit: true,
    saturation: 1.08,
    overcast: 0.1,
  },
};

const PLANET_RADIUS = 6360;
const ATMOSPHERE_RADIUS = 6460;
const RAYLEIGH = [5.802e-3, 13.558e-3, 33.1e-3];
const OZONE = [0.65e-3, 1.881e-3, 0.085e-3];
const MIE_EXTINCTION = 4.44e-3;

export function sunDirection(weather: CottageWeather): THREE.Vector3 {
  const elevation = THREE.MathUtils.degToRad(weather.sunElevation);
  const azimuth = THREE.MathUtils.degToRad(weather.sunAzimuth);
  return new THREE.Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  );
}

/** 日光沿 sunDirection 穿过大气后的线性 RGB 透过率。 */
export function sunTransmittance(weather: CottageWeather): THREE.Color {
  const direction = sunDirection(weather);
  const start = PLANET_RADIUS + 0.2;
  const b = start * direction.y;
  const far = -b + Math.sqrt(b * b + ATMOSPHERE_RADIUS ** 2 - start * start);
  const steps = 48;
  const depth = [0, 0, 0];
  for (let i = 0; i < steps; i += 1) {
    const t = ((i + 0.5) / steps) * far;
    const altitude = Math.sqrt(start * start + t * t + 2 * b * t) - PLANET_RADIUS;
    const rayleigh = Math.exp(-altitude / 8);
    const mie = Math.exp(-altitude / 1.2) * weather.haze;
    const ozone = Math.max(0, 1 - Math.abs(altitude - 25) / 15);
    for (let c = 0; c < 3; c += 1) {
      depth[c] += (RAYLEIGH[c] * rayleigh + MIE_EXTINCTION * mie + OZONE[c] * ozone) * (far / steps);
    }
  }
  return new THREE.Color(Math.exp(-depth[0]), Math.exp(-depth[1]), Math.exp(-depth[2]));
}

/** 天空查找表的方向编码：地平线附近分配更多行。 */
export const SKY_MAPPING_GLSL = /* glsl */ `
  const float SKY_PI = 3.14159265359;
  vec2 skyDirToUv(vec3 d) {
    float elevation = asin(clamp(d.y, -1.0, 1.0)) / (0.5 * SKY_PI);
    return vec2(atan(d.x, d.z) / (2.0 * SKY_PI) + 0.5, 0.5 + 0.5 * sign(elevation) * sqrt(abs(elevation)));
  }
  vec3 skyUvToDir(vec2 uv) {
    float s = uv.y * 2.0 - 1.0;
    float elevation = sign(s) * s * s * 0.5 * SKY_PI;
    float azimuth = (uv.x - 0.5) * 2.0 * SKY_PI;
    return vec3(sin(azimuth) * cos(elevation), sin(elevation), cos(azimuth) * cos(elevation));
  }
`;

export const ATMOSPHERE_GLSL = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uSunStrength;
  uniform float uHaze;
  const float PLANET = 6360.0;
  const float AIR_TOP = 6460.0;
  const vec3 BETA_R = vec3(5.802e-3, 13.558e-3, 33.1e-3);
  const vec3 BETA_O = vec3(0.65e-3, 1.881e-3, 0.085e-3);
  vec3 airDensity(float altitude) {
    return vec3(exp(-altitude / 8.0), exp(-altitude / 1.2) * uHaze, max(0.0, 1.0 - abs(altitude - 25.0) / 15.0));
  }
  float airExit(vec3 p, vec3 d) {
    float b = dot(p, d);
    return -b + sqrt(max(0.0, b * b + AIR_TOP * AIR_TOP - dot(p, p)));
  }
  vec3 airExtinction(vec3 depth) {
    return exp(-(BETA_R * depth.x + vec3(4.44e-3) * depth.y + BETA_O * depth.z));
  }
  vec3 sunDepth(vec3 p) {
    float len = airExit(p, uSunDir);
    vec3 depth = vec3(0.0);
    for (int i = 0; i < 10; i++) {
      float t = (float(i) + 0.5) / 10.0 * len;
      depth += airDensity(length(p + uSunDir * t) - PLANET) * len / 10.0;
    }
    // 地平线以下的太阳被地球挡住。
    float b = dot(p, uSunDir);
    float graze = sqrt(max(0.0, dot(p, p) - b * b));
    return b < 0.0 && graze < PLANET ? vec3(1e4) : depth;
  }
  vec3 skyRadiance(vec3 rd) {
    rd.y = max(rd.y, 0.004);
    rd = normalize(rd);
    vec3 p = vec3(0.0, PLANET + 0.2, 0.0);
    float len = airExit(p, rd);
    float mu = dot(rd, uSunDir);
    float phaseR = 3.0 / (16.0 * 3.14159265) * (1.0 + mu * mu);
    float g = 0.78;
    float phaseM = 3.0 / (8.0 * 3.14159265) * (1.0 - g * g) * (1.0 + mu * mu)
      / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
    vec3 depth = vec3(0.0), sumR = vec3(0.0), sumM = vec3(0.0), multi = vec3(0.0);
    float previous = 0.0;
    for (int i = 0; i < 36; i++) {
      float f = (float(i) + 1.0) / 36.0;
      float next = len * f * f;
      float seg = next - previous;
      vec3 q = p + rd * (previous + 0.5 * seg);
      vec3 density = airDensity(length(q) - PLANET);
      depth += density * seg;
      vec3 light = airExtinction(depth + sunDepth(q));
      sumR += light * density.x * seg;
      sumM += light * density.y * seg;
      // 多次散射的低频近似，避免单次散射的地平线偏暗偏黄。
      multi += airExtinction(depth * 0.6) * (density.x * BETA_R + density.y * 3.0e-3) * seg;
      previous = next;
    }
    float day = smoothstep(-0.08, 0.5, uSunDir.y);
    return uSunStrength * (sumR * BETA_R * phaseR + sumM * 3.996e-3 * phaseM
      + multi * mix(0.012, 0.034, day) * mix(vec3(0.9, 0.85, 1.1), vec3(1.0), day));
  }
`;
