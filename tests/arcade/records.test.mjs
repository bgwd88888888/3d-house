import assert from "node:assert/strict";
import test from "node:test";
import { getRecord } from "../../arcade/records.mjs";

function storageFor(records) {
  return {
    getItem(key) {
      const value = records[key];
      return typeof value === "string" ? value : JSON.stringify(value) ?? null;
    },
  };
}

test("kart counts each track once and finds the fastest valid lap across modes", () => {
  const storage = storageFor({
    "voltkart.v3.bay.race": { lap: 51, time: 110 },
    "voltkart.v3.bay.items": { lap: 47, time: 103 },
    "voltkart.v3.metro.trial": { lap: 42, time: 90 },
    "voltkart.v3.lantern.cup": { lap: 41.018, time: 88 },
    "voltkart.v3.frost.trial": "{",
    "voltkart.v3.mesa.race": { lap: 32, time: 32 },
    "voltkart.v3.maple.race": { lap: "25", time: 61 },
    "voltkart.v2.bay.race": { lap: 20, time: 55 },
  });
  assert.equal(getRecord("kart", storage), "已完赛 3/12 条赛道 · 星灯九折 最快单圈 41.018 秒");
});

test("ace keeps the three difficulties separate and includes archived high scores", () => {
  const storage = storageFor({
    "ace-bomber-best": "1250",
    "ace-bomber-best-hard": "800",
    "ace-bomber-best-inferno": "170",
    "ace-bomber-log-hard": { ranking: [{ score: 920 }], recent: [{ score: 9000 }] },
    "ace-bomber-log-inferno": "{",
  });
  assert.equal(getRecord("ace", storage), "简单 1250 分 · 困难 920 分 · 炼狱 170 分");
});

test("ten derives the closest stop from elapsed time, including a perfect stop", () => {
  const entries = [
    { name: "私人昵称", elapsedMs: 10014, errorMs: 0 },
    { elapsedMs: 9998 },
    { elapsedMs: "10000" },
    null,
  ];
  const record = rows => getRecord("ten", storageFor({ "perfect-ten.v1": { entries: rows } }));
  assert.equal(record(entries), "最小误差 2 毫秒");
  assert.equal(record([...entries, { elapsedMs: 10000 }]), "最小误差 0 毫秒");
});

test("each action game shows only its own numeric achievements", () => {
  const storage = storageFor({
    "last-trench-v1": { best: 730 },
    "riftline.v1.career": { best: 4, wins: 2, nickname: "私人昵称" },
    "zero-rush.v1": { combo: 38, endless: 7, victories: 3 },
  });
  assert.equal(getRecord("trench", storage), "最高得分 730 分");
  assert.equal(getRecord("riftline", storage), "最佳连杀 4 · 累计 2 胜");
  assert.equal(getRecord("zero-rush", storage), "最高连击 38 · 无尽第 7 波 · 决斗 3 胜");
  for (const slug of ["animals", "duel", "unknown"]) assert.equal(getRecord(slug, storage), "");
});

test("unavailable storage, corrupt values and unplayed games have no record", () => {
  const blocked = { getItem() { throw new Error("denied"); } };
  const broken = storageFor({
    "last-trench-v1": { best: 0 },
    "riftline.v1.career": { best: -4, wins: 2.1 },
    "zero-rush.v1": { combo: "38", endless: -7, victories: 0 },
    "ace-bomber-best": "NaN",
    "perfect-ten.v1": { entries: [{ elapsedMs: -1 }, { elapsedMs: null }] },
    "voltkart.v3.bay.race": "{",
  });
  for (const slug of ["kart", "ten", "riftline", "trench", "zero-rush", "ace"]) {
    for (const storage of [null, blocked, broken, storageFor({})]) {
      assert.equal(getRecord(slug, storage), "");
    }
  }
});
