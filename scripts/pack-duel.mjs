// Export just the two entry points for this game, keeping other routes and public assets private.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "bladebound-"));
const site = join(temp, "out");

try {
  const entries = [
    "app/duel", "app/globals.css", "app/layout.tsx", "components/duel", "hooks/duel",
    "lib/duel", "public/games/duel", "package.json", "tsconfig.json", "postcss.config.mjs",
  ];
  for (const entry of entries) cpSync(join(root, entry), join(temp, entry), {recursive: true});
  symlinkSync(join(root, "node_modules"), join(temp, "node_modules"));
  writeFileSync(join(temp, "app/page.tsx"), 'export { default, metadata } from "./duel/page";\n');
  cpSync(join(root, "app/duel/icon.svg"), join(temp, "app/icon.svg"));
  writeFileSync(join(temp, "next.config.mjs"), 'export default {output: "export", trailingSlash: true};\n');
  execFileSync(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "build", "--webpack"], {
    cwd: temp, stdio: "inherit", env: {...process.env, NEXT_TELEMETRY_DISABLED: "1"},
  });
  for (const entry of ["index.html", "duel/index.html"]) {
    const page = readFileSync(join(site, entry), "utf8");
    if (!page.includes("开始对决") || !page.includes("归藏")) throw new Error("Missing fighter selection in " + entry);
  }
  const zip = join(temp, "duel.zip");
  execFileSync("zip", ["-qXr", zip, ".", "-x", "*/.DS_Store", "*/._*"], {cwd: site});
  execFileSync("unzip", ["-tq", zip], {stdio: "inherit"});
  mkdirSync(join(root, "out"), {recursive: true});
  cpSync(zip, join(root, "out/duel.zip"));
} finally {
  rmSync(temp, {recursive: true, force: true});
}
