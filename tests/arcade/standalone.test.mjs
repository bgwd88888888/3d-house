import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { stageGame } from "../../scripts/arcade/stage.mjs";

function buildKart(t, extra = {}) {
  const root = mkdtempSync(join(tmpdir(), "arcade-kart-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "source");
  const lobby = join(root, "out/carry-games");
  const standalone = join(root, "out/qqcar");
  mkdirSync(lobby, { recursive: true });
  writeFileSync(join(lobby, "library.mjs"), "/* lobby history */");
  const files = {
    "index.html": '<body><script src="/_next/static/app.js"></script></body>',
    "404.html": "Not found",
    "_next/static/app.js": 'const cover = "/games/kart/bay.jpg";',
    "games/kart/bay.jpg": "cover",
    ...extra,
  };
  for (const [file, contents] of Object.entries(files)) {
    mkdirSync(dirname(join(source, file)), { recursive: true });
    writeFileSync(join(source, file), contents);
  }
  execFileSync("zip", ["-qXr", join(root, "out/qqcar-online.zip"), "."], { cwd: source });
  stageGame(root, lobby, "kart", standalone);
  return { lobby, standalone, files };
}

test("one kart export serves the root independently and the arcade under /kart/", t => {
  const { lobby, standalone, files } = buildKart(t);
  for (const [file, original] of Object.entries(files)) {
    assert.equal(readFileSync(join(standalone, file), "utf8"), original);
  }
  assert.equal(existsSync(join(standalone, "library.mjs")), false);
  const index = readFileSync(join(lobby, "kart/index.html"), "utf8");
  assert.ok(index.includes('src="/kart/_next/static/app.js"'));
  assert.match(index, /返回游戏大厅/);
  assert.match(index, /lobby history/);
  assert.ok(readFileSync(join(lobby, "kart/_next/static/app.js"), "utf8").includes("/kart/games/kart/bay.jpg"));
  assert.equal(readFileSync(join(lobby, "kart/games/kart/bay.jpg"), "utf8"), "cover");
});

test("reject an arcade-linked or mixed package before either site is published", t => {
  for (const extra of [
    { "index.html": '<body><a href="/">返回游戏大厅</a></body>' },
    { "catalog.mjs": "library" },
    { "ace/index.html": "other game" },
  ]) {
    assert.throws(() => buildKart(t, extra), /standalone kart export/);
  }
});
