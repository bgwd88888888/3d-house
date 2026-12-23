import * as THREE from "three";

/**
 * 复制一份贴图并设为平铺。其他页面共用同一批缓存贴图，
 * 直接改 repeat / wrap 会互相影响，所以小院只改自己的副本（图像数据仍共享）。
 */
export function prepareTiledTextures<K extends string>(
  source: Record<K, THREE.Texture>,
  gl: THREE.WebGLRenderer,
  colorKeys: readonly NoInfer<K>[],
): Record<K, THREE.Texture> {
  const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const entries = (Object.entries(source) as [K, THREE.Texture][]).map(([key, texture]) => {
    const copy = texture.clone();
    copy.wrapS = THREE.RepeatWrapping;
    copy.wrapT = THREE.RepeatWrapping;
    copy.repeat.set(1, 1);
    copy.offset.set(0, 0);
    copy.rotation = 0;
    copy.anisotropy = anisotropy;
    copy.colorSpace = colorKeys.includes(key) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    copy.needsUpdate = true;
    return [key, copy] as const;
  });
  return Object.fromEntries(entries) as Record<K, THREE.Texture>;
}
