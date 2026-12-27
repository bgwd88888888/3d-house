// Head-local coordinates shared by the skin, lids and corneas.
const gaussian = (x: number, y: number) => Math.exp(-x*x - y*y);

export function faceWidth(y: number) {
  const jaw = Math.max(0,-y-0.1);
  return 0.414 * (1-jaw*0.84) * Math.sqrt(Math.max(0, 1-((y+0.017)/0.422)**2));
}

export function faceDepth(x: number, y: number) {
  const dx = Math.abs(x);
  const u = x / (0.414 * (1-Math.max(0,-y-0.1)*0.84));
  const v = (y+0.017)/0.422;
  const skull = 0.402 * Math.sqrt(Math.max(0,1-u*u-v*v));
  const cheek = 0.022 * gaussian((dx-0.196)/0.102,(y+0.094)/0.088);
  const orbit = 0.014 * gaussian((dx-0.154)/0.079,y/0.062);
  const bridge = 0.014 * gaussian(x/0.039,(y+0.061)/0.072);
  const nose = 0.028 * gaussian(x/0.029,(y+0.097)/0.024);
  const lip = 0.017 * gaussian(x/0.078,(y+0.164)/0.053);
  return -0.042-skull-cheek-bridge-nose-lip+orbit;
}

export function blinkAt(seconds: number, racer: number) {
  const t = (seconds + racer * 1.18) % 4.32;
  const phase = Math.max(0,Math.min(1,(t-3.9)/0.068,(4.143-t)/0.127));
  return phase*phase*(3-2*phase);
}
