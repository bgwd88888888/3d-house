import { Color } from "three";
import type { SurfaceZone } from "../../challenges";
import { isFastLine } from "../../courseThemes";
import { paint } from "./markings";

type Surface = { base: string; light: string; pattern: string };

// Only the current course's pattern enters the shader. Coordinates are in
// tile units, with positive y pointing in the direction of travel.
const surfaces: Record<SurfaceZone["kind"], Surface> = {
  water: { base: "#064079", light: "#82f3ff", pattern: `
    float swell = sin(22.*y + 2.*cos(8.*x + t) - 1.4*t);
    float chop = sin(41.*y + 3.*x + .9*t);
    return .25 + .14*swell + .6*smoothstep(1., 2., swell + chop);` },
  sand: { base: "#a24b20", light: "#ffdf80", pattern: `
    float ridge = fract(6.*y + .4*sin(4.*x) + .12*sin(10.*x + 8.*y));
    return .22 + .68*ridge - .17*smoothstep(.87, 1., ridge);` },
  draft: { base: "#36127b", light: "#78faff", pattern: `
    float lane = abs(fract(5.*x + .13*sin(4.*y - t)) - .5);
    return .14 + inside(lane - .06) * (.47 + .32*sin(7.*y - 6.*t + x));` },
  gutter: { base: "#172634", light: "#85cbc3", pattern: `
    float rib = abs(fract(13.*y + .55*abs(x)) - .5);
    float grate = max(rib - .23, abs(fract(2.5*x + .5) - .5) - .38);
    return .22*(1. - inside(grate)) + .55*inside(abs(grate) - .035);` },
  ice: { base: "#3a77b3", light: "#f1ffff", pattern: `
    vec2 fissure = abs(fract(vec2(1.4*x + 2.*y, 2.*x - 3.*y) + .05*sin(31.*y)) - .5);
    return .28 + .3*fissure.x + .46*inside(min(fissure.x, fissure.y) - .025)
      + .18*sin(9.*x + 7.*y - t);` },
  lantern: { base: "#761740", light: "#ffbd51", pattern: `
    float lamp = length(vec2(5.*(abs(x) - .55), 3.5*(fract(3.*y) - .5)));
    return (.85 + .15*sin(3.*t)) * (1. - smoothstep(.3, 1.24, lamp)) + .2*inside(abs(lamp - .9) - .04);` },
  grass: { base: "#325624", light: "#b6d452", pattern: `
    float blade = abs(fract(16.*x + 2.*y + .2*sin(12.*y + t)) - .5);
    return .12 + .43*inside(blade - .16) + .17*(1. + cos(15.*y + 13.*x));` },
  current: { base: "#0c3263", light: "#26f6e0", pattern: `
    float flow = sin(x*15. + 2.*sin(6.*y - 3.*t));
    return .24 + .12*flow + .59*smoothstep(.63, 1., flow)*(.7 + .3*sin(9.*y - t));` },
  cloud: { base: "#4086a7", light: "#fff7d9", pattern: `
    vec2 puff = fract(vec2(2.*x + .55*y, 4.*y - .24*t)) - .5;
    return .15 + .68*(1. - smoothstep(.15, .63, length(puff))) + .15*inside(abs(length(puff) - .42) - .03);` },
  magma: { base: "#29132b", light: "#ff6f0f", pattern: `
    float seam = abs(sin(6.*x + 2.*sin(13.*y)) + .77*cos(15.*y + 1.8*x));
    return (.83 + .16*sin(4.*t + 9.*y)) * (1. - smoothstep(.06, .49, seam));` },
  moss: { base: "#134734", light: "#92d438", pattern: `
    float clump = sin(13.*x + 1.7*sin(8.*y)) + cos(19.*y - 2.*x);
    return .2 + .55*smoothstep(-.6, 1.5, clump) + .11*sin(35.*x - 40.*y);` },
  magnet: { base: "#271666", light: "#ef61ff", pattern: `
    float rail = abs(abs(x) - .53);
    float coil = abs(fract(9.*y - t) - .5);
    return .13 + .46*inside(rail - .05) + .32*inside(max(rail - .19, coil - .23));` },
};

const warning = `
  float stripe = step(.5, fract(7.*y + 2.8*abs(x)));
  vec3 amber = vec3(1., .55, .035);
  color = mix(color, mix(ink, amber, stripe), inside(.86 - q.x));
  float triangle = max(-.53 - q.y, q.x*1.79 + .63*q.y - .43);
  color = mix(color, ink, inside(triangle - .085));
  color = mix(color, amber, inside(triangle));
  float stem = max(q.x - .048, abs(q.y - .065) - .25);
  float dotMark = length(vec2(q.x, q.y + .32)) - .067;
  color = mix(color, ink, inside(min(stem, dotMark)));`;

const wings = `
  float stream = smoothstep(-.7, .97, cos(14.*y - 6.*clock));
  color = mix(color, mix(vec3(.02,.48,.32), vec3(.63,1.,.84), stream), inside(.91 - q.x));
  float wing = max(abs(q.y + .94*q.x - .29) + .11*q.x - .16, q.x - .65);
  color = mix(color, ink, inside(wing - .065));
  color = mix(color, vec3(.77,1.,.89), inside(wing));
  color = mix(color, vec3(.02,1.,.58), inside(abs(q.x - .84) - .021));`;

export function surfacePaint(kind: SurfaceZone["kind"], clock: { value: number }) {
  const { base, light, pattern } = surfaces[kind];
  return paint({ clock, baseTint: { value: new Color(base) }, glint: { value: new Color(light) } }, `
    uniform vec3 baseTint;
    uniform vec3 glint;
    float pattern(float x, float y, float t) { ${pattern} }
    void main() {
      float x = mark.x*2. - 1., y = mark.y;
      vec2 q = vec2(abs(x), fract(y)*2. - 1.);
      vec3 ink = vec3(.009, .013, .035);
      vec3 color = mix(baseTint, glint, clamp(pattern(x, y, clock), 0., 1.));
      color = mix(color, ink, inside(.8 - q.x));
      ${isFastLine(kind) ? wings : warning}
      gl_FragColor = vec4(color, .88);
      #include <colorspace_fragment>
    }`);
}
