import { Sculpt } from "./sculpt";

const metal = 0x323237, wood = 0x77462a;
export const muzzle = 1.143;

function hands(model: Sculpt) {
  const skin = 0xb57d59;
  model.oval(skin, [-0.023, -0.06, 0.278], [0.034, 0.058, 0.047], [0.52, 0, 0]);
  model.oval(skin, [0.016, -0.015, 0.535], [0.036, 0.049, 0.064], [0.12, 0.23, 0]);
  for (let i = 0; i < 4; i++) {
    model.oval(skin, [0.011, -0.026 - i * 0.019, 0.322 - i * 0.014], [0.014, 0.011, 0.035], [0.16, -0.26, 0]);
    model.oval(skin, [-0.025, 0.003, 0.501 + 0.022 * i], [0.012, 0.031, 0.011], [0, 0, -0.28]);
  }
  model.oval(0xa86f4f, [0.03, 0.029, 0.512], [0.016, 0.019, 0.051]);
}

export function rifle() {
  const model = new Sculpt();
  model.box(wood, [0, -0.048, 0.12], [0.053, 0.109, 0.251], [-0.17, 0, 0]);
  model.box(metal, [0, -0.068, 0], [0.055, 0.115, 0.014], [-0.17, 0, 0]);
  model.box(wood, [0, -0.017, 0.25], [0.045, 0.067, 0.156], [-0.24, 0, 0]);
  model.box(wood, [0, 0.008, 0.634], [0.043, 0.061, 0.65]);
  model.box(metal, [0, 0.033, 0.386], [0.049, 0.041, 0.18]);
  model.link(metal, [0, 0.045, 0.312], [0, 0.045, muzzle], 0.016);
  model.link(metal, [0, 0.046, 0.334], [-0.065, 0.058, 0.334], 0.008);
  model.oval(metal, [-0.066, 0.057, 0.334], [0.014, 0.014, 0.014]);
  model.box(metal, [0, 0.065, 1.102], [0.01, 0.031, 0.017]);
  for (const z of [0.615, 0.899, 0.955]) model.box(metal, [0, 0.017, z], [0.048, 0.085, 0.022]);
  model.link(0x65523b, [0, -0.095, 0.097], [0, -0.16, 0.512], 0.022, 0.005);
  model.link(0x65523b, [0, -0.16, 0.512], [0, -0.018, 0.897], 0.022, 0.005);
  model.link(metal, [0, 0, 0.983], [0, 0, 1.161], 0.013);
  model.box(0x858782, [0, 0, 1.142], [0.021, 0.095, 0.012]);
  model.box(0x969592, [0, 0, 1.302], [0.011, 0.033, 0.312]);
  model.link(0xabaeaa, [0, -0.012, 1.146], [0, -0.012, 1.469], 0.004);
  hands(model);
  return model.build();
}

export function flash() {
  const model = new Sculpt();
  model.oval(0xffc74e, [0, 0, 0.09], [0.073, 0.073, 0.19]);
  model.oval(0xfff7cc, [0, 0, 0.182], [0.061, 0.061, 0.167]);
  for (let i = 0; i < 7; i++) {
    const a = i * 2 * Math.PI / 7;
    model.link(0xffa22f, [0, 0, 0.007], [Math.cos(a) * 0.109, Math.sin(a) * 0.109, i * 0.027], 0.008);
  }
  return model.build();
}
