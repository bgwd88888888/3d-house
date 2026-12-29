import assert from "node:assert/strict";
import test from "node:test";
import { games, featured, categories, selectGames } from "../../arcade/catalog.mjs";
import { orderByList, toggleItem } from "../../arcade/library.mjs";

test("each public route is unique and every featured game exists", () => {
  const ids = games.map(game => game.slug);
  assert.equal(ids.length, new Set(ids).size);
  for (const id of ids) assert.match(id, /^[a-z0-9-]+$/);
  for (const game of featured) assert.ok(games.includes(game));
});

test("filtering by category partitions the whole library", () => {
  const all = categories.slice(1).flatMap(category => selectGames(games, { category, query: "" }));
  assert.equal(all.length, games.length);
  assert.deepEqual(new Set(all), new Set(games));
});

test("case insensitive, mixed language searches respect current filter", () => {
  const results = (query, category = "全部") => selectGames(games, { query, category }).map(g => g.slug);
  assert.deepEqual(results("  kArT  漂移 "), ["kart"]);
  assert.deepEqual(results("战壕", "射击"), ["trench"]);
  assert.deepEqual(results("赛车", "休闲"), []);
  assert.deepEqual(results(" .*$ "), []);
});

test("saved list order survives missing games and repeated toggles", () => {
  const previous = ["ace", "retired", "trench"];
  const selected = toggleItem(previous, "kart");
  assert.deepEqual(orderByList(games, selected).map(g => g.slug), ["kart", "ace", "trench"]);
  assert.deepEqual(toggleItem(selected, "kart"), previous);
  assert.deepEqual(previous, ["ace", "retired", "trench"]);
});
