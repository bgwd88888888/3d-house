import type { CircuitId } from "../../circuits";

export function landscapeLighting(id: CircuitId) {
  if (id === "abyss") return `
    vec2 field = world * .265;
    field += .82 * sin(1.13 * field.yx + sunTime * vec2(.57,-.63));
    float vein = abs(sin(field.x + sunTime * .72) + sin(field.y - sunTime * .38));
    float pool = texture2D(aggregate, world * .024 + sunTime * .009).a;
    outgoingLight *= .81 + .36 * pool;
    outgoingLight += vec3(.026,.39,.47) * (1.-smoothstep(.024,.33,vein)) * pool * nearSurface;
    outgoingLight += vec3(.036,.17,.34) * (.13 + .87 * grazing) * grains.a;
  `;
  if (id === "ruins" || id === "bayan") return `
    vec2 branch = world * ${id === "ruins" ? ".067" : ".016"} + .021 * sin(sunTime*.69 + world*.23);
    float leaf = texture2D(aggregate, branch).a;
    float canopy = smoothstep(.27,.81, leaf) * (1.-smoothstep(.27,.64,shade));
    outgoingLight *= 1. - ${id === "ruins" ? ".51" : ".28"} * canopy;
    outgoingLight += vec3(.13,.104,.051) * (1.-smoothstep(.17,.49,leaf)) * nearSurface;
  `;
  if (id === "caldera" || id === "orbit" || id === "celestial") return `
    vec4 streak = texture2D(aggregate, vMapUv * vec2(2.,.5));
    float wash = .04 + .25 * smoothstep(.17,.47,abs(vMapUv.x-.5));
    float trace = .5+.5*cos(12.566*vMapUv.y+2.*streak.a+sunTime*.94);
    vec3 bank = ${id === "caldera" ? "vec3(1.3,.164,.011)" : id === "celestial"
      ? "mix(vec3(.46,.19,.019),vec3(.7,.22,.071),trace)" : "mix(vec3(.014,.32,.81),vec3(.53,.042,.73),trace)"};
    outgoingLight += bank * (wash+.07*grazing) * (.24+trace*streak.a) * nearSurface;
  `;
  return "";
}
