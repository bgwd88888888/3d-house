import * as T from "three";

export function battlefieldLight(scene: T.Scene) {
  const picture = new T.TextureLoader().load("./horizon.webp");
  picture.colorSpace = T.SRGBColorSpace;
  picture.wrapS = T.MirroredRepeatWrapping;
  const sky = new T.Mesh(new T.SphereGeometry(215, 60, 32), new T.ShaderMaterial({
    uniforms: { picture: { value: picture } },
    vertexShader: `
      varying vec3 eyeRay;
      void main() {
        eyeRay = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
      }`,
    fragmentShader: `
      varying vec3 eyeRay;
      uniform sampler2D picture;
      void main() {
        vec3 ray = normalize(eyeRay);
        float x = atan(ray.x,-ray.z)/3.2 + .5;
        float y = asin(ray.y) * 1.32 + .103;
        float v = y < .72 ? y : .72 + .276 * (1. - exp(-3.62 * (y - .72)));
        vec3 sky = texture2D(picture, vec2(x, v)).rgb;
        gl_FragColor = vec4(mix(sky,vec3(.085,.119,.14),smoothstep(.75,1.29,y)),1.);
        #include <colorspace_fragment>
      }`,
    side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
  }));
  sky.renderOrder = -1;
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffd59b, 3.62);
  sun.position.set(25, 22, -51);
  sun.target.position.set(0, 0, -20);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -30, right: 30, top: 24, bottom: -24, far: 97, near: .5});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00018;
  sun.shadow.normalBias = .033;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 1.5;
  const fill = new T.DirectionalLight(0xc6dbff, .62);
  fill.position.set(-5, 6, 8);
  scene.add(new T.HemisphereLight(0xc3d6ed, 0x838798, 1.38), fill, sun, sun.target);
  scene.fog = new T.FogExp2(0xbba48a, .0117);
  return {sun, picture};
}
