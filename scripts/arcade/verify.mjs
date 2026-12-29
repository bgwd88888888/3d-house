import { execFile } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { setTimeout as wait } from "node:timers/promises";
import { games } from "../../arcade/catalog.mjs";

const run = promisify(execFile);
const { values: { quick, qqcar }, positionals } = parseArgs({
  options: { quick: { type: "boolean" }, qqcar: { type: "boolean" } }, allowPositionals: true,
});
const project = qqcar ? "qqcar" : "carry-games";
const root = fileURLToPath(new URL(`../../out/${project}/`, import.meta.url));
const base = new URL(positionals[0] ?? `https://${project}.pages.dev/`);
function quickFiles() {
  const entries = qqcar
    ? ["index.html", "icon.svg", "games/kart/bay.jpg"]
    : ["index.html", "main.mjs", "catalog.mjs", "style.css", ...games.map(game => game.slug + "/index.html")];
  // The initial HTML can load even when a lazy-loaded game chunk is missing.
  const assets = qqcar ? "_next/static" : "kart/_next/static";
  const chunks = readdirSync(join(root, assets), { recursive: true })
    .filter(file => /\.(js|css)$/.test(file))
    .map(file => assets + "/" + file);
  return [...entries, ...chunks];
}

const files = quick
  ? quickFiles()
  : readdirSync(root, { recursive: true })
    .filter(file => file !== "_headers" && statSync(join(root, file)).isFile())
    .sort((a, b) => Number(b.endsWith("index.html")) - Number(a.endsWith("index.html")));

async function compare(file) {
  const route = file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
  const url = new URL(route, base).href;
  const headOnly = quick && file.endsWith("/index.html") && file !== "kart/index.html";
  const { stdout } = await run("curl", [
    "--fail", "--silent", "--show-error", "--compressed", "--max-time", quick ? "12" : "45",
    ...(quick ? [] : ["--retry", "2", "--retry-all-errors"]), ...(headOnly ? ["--head"] : []),
    "--write-out", "\n%{http_code} %{content_type}", url,
  ], { encoding: "buffer", maxBuffer: 27 * 1024 ** 2 });
  const boundary = stdout.lastIndexOf(10);
  const status = stdout.toString("utf8", boundary + 1);
  if (!status.startsWith("200 ") || (/\.m?js$/.test(file) && !status.includes("javascript"))) {
    throw new Error(status);
  }
  if (quick && file.endsWith(".html") && !/^200 text\/html\b/i.test(status)) throw new Error(status);
  if (headOnly) return;
  if (!stdout.subarray(0, boundary).equals(readFileSync(join(root, file)))) throw new Error("Content mismatch");
}

async function expectMissing(route) {
  const { stdout } = await run("curl", [
    "--silent", "--show-error", "--max-time", "12", "--output", "/dev/null",
    "--write-out", "%{http_code}", new URL(route, base).href,
  ]);
  if (stdout !== "404") throw new Error(`Expected 404, got ${stdout}`);
}

async function verify(file, check) {
  // Retry individual quick checks while the new deployment reaches the edge.
  for (let attempt = 0; ; attempt++) {
    try {
      return await check(file);
    } catch (error) {
      if (!quick || attempt >= 4) throw error;
      await wait(1500 * 2 ** attempt);
    }
  }
}

async function checkAll(paths, check, result) {
  let checked = 0;
  let position = 0;
  async function worker() {
    while (position < paths.length) {
      const file = paths[position++];
      try {
        await verify(file, check);
        checked++;
        if (file.endsWith("index.html") || checked % 100 === 0) console.log(checked, file);
      } catch (error) {
        console.error(file, error.message);
        process.exitCode = 1;
      }
      await wait(55);
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`${base.host}: ${checked}/${paths.length} ${result}`);
}

await checkAll(files, compare, quick ? "file and route checks passed" : "public files matched local bytes");
if (qqcar) {
  await checkAll(["catalog.mjs", ...games.map(game => game.slug + "/")], expectMissing, "arcade paths returned 404");
}
