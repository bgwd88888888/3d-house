import type { TestContext } from "node:test";

// Leave image completion under test control, including disposal during loading.
export function imageLoader(t: TestContext) {
  const pending: { src: string; onload: (() => void) | null }[] = [];
  class Image {
    src = "";
    onload = null;
    constructor() { pending.push(this); }
  }
  const gradient = () => ({ addColorStop: () => undefined });
  const context = new Proxy({ createLinearGradient: gradient, createRadialGradient: gradient }, {
    get: (target, key) => Reflect.get(target, key) ?? (() => undefined),
  });
  const document = { createElement: () => ({ getContext: () => context }) };
  for (const [name, value] of Object.entries({ Image, ImageData: class {}, Path2D: class {}, document })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
  return pending;
}
