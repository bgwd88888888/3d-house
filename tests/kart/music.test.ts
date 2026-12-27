import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "node:test";
import { addMusicFiles, classics, localSongs, originals } from "../../lib/kart/playlist";
import { loadAudioSettings, storeAudioSetting } from "../../lib/kart/records";

test("the ten original tracks ship as separate local audio files", () => {
  assert.equal(originals.length, 10);
  assert.equal(new Set(originals.map(song => song.source)).size, originals.length);
  for (const { source } of originals) {
    assert.ok(typeof source === "string" && source.startsWith("/games/kart/music/"));
    assert.ok(statSync("public" + source).size > 0);
  }
});

test("local imports skip empty, duplicate and unrelated files without displacing existing songs", () => {
  const first = new File(["one"], "1.MP3");
  const previous = [first];
  const more = ["2.m4a", "3.ogg", "4.wav", "5.flac", "6.mp3"].map(name => new File(["clip"], name));
  const files = addMusicFiles(previous, [new File([], "empty.mp3"), new File(["text"], "note.txt"), first, ...more]);
  assert.deepEqual(files.map(file => file.name), ["1.MP3", "2.m4a", "3.ogg", "4.wav", "5.flac"]);
  assert.deepEqual(previous, [first]);
});

test("classic song names are suggestions only and never point to remote streams", () => {
  const files = classics.map(({ title, subtitle }) => new File(["music"], subtitle + " - " + title + ".mp3"));
  assert.deepEqual(localSongs(files), classics.map((song, i) => ({ ...song, source: files[i] })));
  const custom = new File(["music"], "跑山.夜场.wav");
  assert.deepEqual(localSongs([custom]), [{ title: "跑山.夜场", subtitle: "本地音乐", source: custom }]);
});

test("music and effects restore independently and invalid volume settings fall back", t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  const defaults = loadAudioSettings();
  storeAudioSetting("music", false);
  storeAudioSetting("volume", 0);
  assert.deepEqual(loadAudioSettings(), { ...defaults, music: false, effects: true, volume: 0 });
  storeAudioSetting("music", true);
  storeAudioSetting("effects", false);
  storeAudioSetting("volume", 105);
  assert.deepEqual(loadAudioSettings(), { ...defaults, music: true, effects: false });
});
