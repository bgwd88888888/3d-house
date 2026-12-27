// Build the Netlify ZIP from the game route so its loading screen is in the first response.
// Usage: node scripts/pack-kart.mjs
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const work = mkdtempSync(join(tmpdir(), "qqcar-"));
const output = join(root, "out", process.argv.includes("--online") ? "qqcar-online.zip" : "qqcar.zip");

try {
  cpSync(join(root, "app/kart"), join(work, "app"), { recursive: true });
  for (const file of [
    "app/layout.tsx", "app/globals.css", "components/kart", "hooks/kart", "lib/kart",
    "public/games/kart", "package.json", "tsconfig.json", "postcss.config.mjs",
  ]) {
    cpSync(join(root, file), join(work, file), { recursive: true });
  }
  symlinkSync(join(root, "node_modules"), join(work, "node_modules"), "dir");
  writeFileSync(join(work, "next.config.mjs"), 'export default { output: "export" };\n');
  execFileSync(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "build", "--webpack"], {
    cwd: work, stdio: "inherit",
  });

  const site = join(work, "out");
  const html = readFileSync(join(site, "index.html"), "utf8");
  if (!html.includes('role="status"')) throw new Error("Missing initial kart loading screen");
  const archive = join(work, "qqcar.zip");
  execFileSync("zip", ["-qXr", archive, ".", "-x", "*/.DS_Store", "*/._*"], { cwd: site });
  mkdirSync(join(root, "out"), { recursive: true });
  cpSync(archive, output);
  console.log(output);
} finally {
  rmSync(work, { recursive: true, force: true });
}
