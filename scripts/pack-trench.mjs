// node scripts/pack-trench.mjs   (optional ESBUILD=/path/to/esbuild)
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const work = mkdtempSync(join(tmpdir(), "trench-"));
const site = join(work, "site");
const read = file => readFileSync(join(root, file), "utf8");
const mime = { webp: "image/webp", svg: "image/svg+xml", mp3: "audio/mpeg" };
const assets = {};
try {
  cpSync(join(root, "public/games/trench"), site, {recursive: true, filter: file => !file.split("/").pop().startsWith(".")});
  for (const file of readdirSync(site, { recursive: true })) {
    const type = mime[file.split(".").pop()];
    if (type) assets["./" + file] = "data:" + type + ";base64," + readFileSync(join(site, file), "base64");
  }
  const args = ["lib/trench/main.ts", "--bundle", "--minify", "--target=es2020", "--legal-comments=none", "--outfile=" + join(site, "game.js")];
  const esbuild = process.env.ESBUILD;
  execFileSync(esbuild || "npx", esbuild ? args : ["--yes", "esbuild@0.28.2", ...args], { cwd: root, stdio: "inherit" });
  const html = read("lib/trench/ui/index.html");
  const css = read("lib/trench/ui/style.css");
  writeFileSync(join(site, "index.html"), html);
  writeFileSync(join(site, "style.css"), css);
  const license = read("node_modules/three/LICENSE");
  writeFileSync(join(site, "licenses.txt"), license + "\n" + read("public/games/trench/terrain/sources.txt"));
  const script = readFileSync(join(site, "game.js"), "utf8").replace(/<\/script/gi, "<\\/script");
  const embedded = html.replace('<link rel="stylesheet" href="./style.css">', () => "<style>" + css + "</style>")
    .replace(/"\.\/[^"]+\.(?:webp|svg)"/g, match => JSON.stringify(assets[match.slice(1, -1)]));
  for (const file of ["./cover.webp", "./title.webp", "./medal.svg"]) delete assets[file];
  const offline = embedded.replace('<script src="./game.js"></script>', () =>
    "<!--" + license + "-->\n<script>const TRENCH_ASSETS=" + JSON.stringify(assets) + ";\n" + script + "</script>");
  if (offline.includes("undefined>") || !offline.includes("data:image/webp")) throw new Error("Missing embedded assets");
  const zip = join(work, "trench.zip");
  execFileSync("zip", ["-qXr", zip, "."], { cwd: site });
  execFileSync("unzip", ["-tq", zip], {stdio: "inherit"});
  for (const dir of ["out", "html"]) mkdirSync(join(root, dir), {recursive: true});
  cpSync(zip, join(root, "out/trench.zip"));
  writeFileSync(join(root, "html/last-trench.html"), offline);
} finally {
  rmSync(work, {recursive: true, force: true});
}
