import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { installReturnLink } from "./return.mjs";
import { adaptLegacy } from "./legacy.mjs";

const packages = {
  animals: "out/animals.zip",
  kart: "out/qqcar-online.zip",
  trench: "out/trench.zip",
  riftline: "out/riftline.zip",
  "zero-rush": "out/zero-rush.zip",
  ace: "html/ace-bomber.html",
  duel: "out/bladebound.html",
  ten: "public/games/ten-second-challenge",
};

function unpack(path, folder) {
  const entries = execFileSync("unzip", ["-Z1", path], { encoding: "utf8" }).split("\n");
  if (entries.some(file => file.startsWith("/") || file.split("/").includes("..")) || !entries.includes("index.html")) {
    throw new Error(`Invalid game archive: ${path}`);
  }
  execFileSync("unzip", ["-oq", path, "-d", folder]);
  rmSync(join(folder, "_headers"), { force: true });
}

function connectLobby(index, slug, library) {
  const source = readFileSync(index, "utf8");
  const end = source.lastIndexOf("</body>");
  if (end < 0) throw new Error("Missing closing body in " + index);
  // Inline module keeps standalone games' content policies and offline paths intact.
  const script = `<script type="module">
${library}
const slug = ${JSON.stringify(slug)};
saveList("recent", [slug, ...readList("recent").filter(item => item !== slug)].slice(0, 50));
${slug === "ten" ? "" : `(${installReturnLink.toString()})();`}
</script>`;
  writeFileSync(index, source.slice(0, end) + script + source.slice(end));
}

function copyStandaloneKart(folder, destination) {
  const html = readFileSync(join(folder, "index.html"), "utf8");
  const arcadePaths = ["catalog.mjs", ...Object.keys(packages)];
  if (!existsSync(join(folder, "404.html")) || !existsSync(join(folder, "games/kart")) ||
      arcadePaths.some(path => existsSync(join(folder, path))) ||
      /carry-games\.pages\.dev|carry\.arcade\.|返回游戏大厅|\/kart\/_next\//.test(html)) {
    throw new Error("Expected the standalone kart export in out/qqcar-online.zip");
  }
  // Preserve the root paths before adding the arcade prefix and navigation.
  cpSync(folder, destination, { recursive: true });
}

export function stageGame(root, site, slug, standaloneKart) {
  const path = join(root, packages[slug]);
  const folder = join(site, slug);
  const index = join(folder, "index.html");
  mkdirSync(folder);
  if (path.endsWith(".zip")) unpack(path, folder);
  else if (path.endsWith(".html")) cpSync(path, index);
  else cpSync(path, folder, { recursive: true });
  if (slug === "kart" && standaloneKart) copyStandaloneKart(folder, standaloneKart);
  adaptLegacy(site, slug);
  const library = readFileSync(join(site, "library.mjs"), "utf8");
  connectLobby(index, slug, library);
}
