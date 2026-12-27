import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function kartPaths(source) {
  // The next bootstrap also uses "/_next/" as a delimiter to infer its prefix.
  // Change Webpack's chunk base without replacing that delimiter.
  return source
    .replace(/(?<=[("'\x60])\/(?:_next\/static\/|games\/kart\/|icon\.svg\b)/g, "/kart$&")
    .replace(/(\.p=["'])\/_next\//g, "$1/kart/_next/");
}

export function adaptLegacy(site, slug) {
  // The animal cards already resolve all assets relative to the current folder.
  if (slug !== "kart") return;
  const folder = join(site, slug);
  for (const file of readdirSync(folder, { recursive: true })) {
    if (!/\.(?:html|css|js|txt)$/.test(file)) continue;
    const path = join(folder, file);
    const original = readFileSync(path, "utf8");
    const adapted = kartPaths(original);
    if (adapted !== original) writeFileSync(path, adapted);
  }
}
