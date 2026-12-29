import { execFileSync } from "node:child_process";
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { games } from "../arcade/catalog.mjs";
import { prepareArt } from "./arcade/assets.mjs";
import { stageGame } from "./arcade/stage.mjs";

const { values: { "no-zip": directoryOnly } } = parseArgs({ options: { "no-zip": { type: "boolean" } } });
const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "out");
mkdirSync(output, { recursive: true });
const work = mkdtempSync(join(output, "arcade-build-"));
const site = join(work, "carry-games");
const kart = join(work, "qqcar");
const zip = join(work, "carry-games.zip");

function checkFiles(directory) {
  let count = 0;
  for (const file of readdirSync(directory, { recursive: true })) {
    const stat = lstatSync(join(directory, file));
    if (stat.isDirectory()) continue;
    if (!stat.isFile() || stat.size > 25 * 1024 ** 2 || /(^|\/)\.|\.(zip|map|ts|pem|key)$/i.test(file)) {
      throw new Error("Unexpected or oversized asset: " + file);
    }
    count++;
  }
  if (count > 20_000) throw new Error("Too many files for Cloudflare Pages Free");
  return count;
}

try {
  cpSync(join(root, "arcade"), site, { recursive: true, filter: path => !path.endsWith(".DS_Store") });
  for (const { slug } of games) stageGame(root, site, slug, kart);
  await prepareArt(root, site);
  const count = checkFiles(site);
  const kartCount = checkFiles(kart);
  if (!directoryOnly) {
    execFileSync("zip", ["-qXr", zip, "."], { cwd: site });
    execFileSync("unzip", ["-tq", zip]);
    if (count > 1000) console.warn("ZIP for backup only. Use Wrangler above 1,000 files.");
  }
  for (const project of ["carry-games", "qqcar"]) {
    rmSync(join(output, project), { recursive: true, force: true });
    renameSync(join(work, project), join(output, project));
  }
  if (!directoryOnly) renameSync(zip, join(output, "carry-games.zip"));
  console.log(`${games.length} games, ${count} files → out/carry-games${directoryOnly ? "/" : ".zip"}`);
  console.log(`Standalone kart, ${kartCount} files → out/qqcar/`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
