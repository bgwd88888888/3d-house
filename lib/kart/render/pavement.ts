// A metre of curb and the paired centre lines must have the same width on
// narrow shortcuts, ordinary straights and the wide entrance to a fork.
export const pavementUv = `
  varying vec4 vLane;
  float roadU(float x, float w) {
    float m = abs(x);
    float middle = clamp((m - 1.6) / max(.5, w - 3.3), 0., 1.);
    float across = min(m, 1.6) + middle * 3.7 + max(0., m - w + 1.7);
    return .5 + sign(x) * across / 14.;
  }
  float pavementU() {
    float w = vLane.y + .05;
    float side = sign(vLane.z);
    float extension = abs(vLane.z);
    float inside = w - side * vLane.x;
    if (extension < .001 || inside >= 1.7) return roadU(vLane.x, w);
    // Reveal a second lane inward from its outside edge. The inner curb
    // reappears only as the two decks separate at the nose of the divider.
    float toEdge = inside + extension;
    float branch = max(3.5, vLane.w + .05);
    if (inside < 0.) return roadU(side * (branch - toEdge), branch);
    float shoulder = min(toEdge, 1.7 + .34 * sin(inside * 1.84));
    shoulder = mix(shoulder, inside, smoothstep(branch * 1.38, branch * 1.98, extension));
    return .5 + side * (.5 - shoulder / 14.);
  }
`;

// One extra look-up in the shared aggregate texture. Weathering is in
// world space so the stains never repeat in step with the road markings.
export const pavementPaint = `
  vec2 asphaltUv = vec2(pavementU(), vMapUv.y);
  vec2 roadWorld = cameraPosition.xz - (vec4(vViewPosition,0.) * viewMatrix).xz;
  vec4 weathering = texture2D(aggregate, roadWorld * .0183);
  float shoulderDistance = vLane.y - abs(vLane.x) + max(0., sign(vLane.x) * vLane.z);
  float edgeOcclusion = 1. - smoothstep(-.12, 1.45, shoulderDistance);
  float grit = 1. - smoothstep(.16, .5, weathering.a);
  diffuseColor *= texture2D(map, asphaltUv);
  diffuseColor.rgb *= (1.015 - .28 * edgeOcclusion - (.085 + .13 * edgeOcclusion) * grit);
  // Feather the lane divider into the asphalt before the actual split.
  float seam = vLane.y - sign(vLane.z) * vLane.x;
  float nose = smoothstep(3.6, 7., abs(vLane.z)) * (1. - smoothstep(7.8, 10.4, abs(vLane.z)));
  float hatching = abs(fract(vMapUv.y * 9. + .34 * abs(seam)) - .5);
  float paint = (1. - smoothstep(.08, .14, hatching)) * (1. - smoothstep(.58, .75, abs(seam)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92,.88,.68), .74 * nose * paint);
`;
