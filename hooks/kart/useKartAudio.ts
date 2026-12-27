import { useEffect, useState, type RefObject } from "react";
import type { KartEngine } from "@/lib/kart/engine";
import { originals } from "@/lib/kart/playlist";
import { loadAudioSettings, storeAudioSetting } from "@/lib/kart/records";
import { wrap } from "@/lib/kart/track";
import { useMusicLibrary } from "./useMusicLibrary";
import { useMusicPlayback } from "./useMusicPlayback";

export function useKartAudio(engine: RefObject<KartEngine | null>, ready: boolean, racing: boolean) {
  const library = useMusicLibrary();
  const [settings, setSettings] = useState(loadAudioSettings);
  const [muted, setMuted] = useState(false);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [index, setIndex] = useState(0);
  const [failures, setFailures] = useState(0);
  const [error, setError] = useState("");
  const { music, effects, volume, local } = settings;
  const songs = local && library.songs.length ? library.songs : originals;
  const current = songs[index] ?? songs[0];
  const playing = !muted && music && (racing || (open && preview)) && failures < songs.length;

  useEffect(() => {
    if (ready) engine.current?.setSound(!muted && effects);
  }, [engine, ready, muted, effects]);

  function change<K extends keyof typeof settings>(key: K, value: typeof settings[K]) {
    setSettings(previous => ({ ...previous, [key]: value }));
    storeAudioSetting(key, value);
  }

  function select(next: number, listen = true) {
    setFailures(0);
    setError("");
    setIndex(next);
    setPreview(listen && open);
  }

  function step(direction: number) {
    select(wrap(index + direction, songs.length));
  }

  useMusicPlayback(current.source, playing, volume, songs.length === 1, () => step(1), blocked => {
    if (blocked || failures + 1 >= songs.length) {
      setFailures(songs.length);
      setError(blocked ? "浏览器阻止了播放，点试听重试。" : "歌单无法播放，请检查音频文件。");
    } else {
      setFailures(failures + 1);
      setError(`无法播放「${current.title}」，已跳过。`);
      setIndex(wrap(index + 1, songs.length));
    }
  });

  function switchList(next: boolean) {
    if (next === local) return;
    change("local", next);
    select(0, false);
  }

  function remove(indexToRemove: number) {
    library.remove(indexToRemove);
    if (songs.length === 1) switchList(false);
    else select(indexToRemove < index ? index - 1 : index % (songs.length - 1), preview);
  }

  return {
    ...settings, muted, open, songs, index, current, playing, error, library,
    show: () => setOpen(true),
    close: () => { setOpen(false); setPreview(false); },
    toggleMute: () => setMuted(value => !value),
    toggleEffects: () => change("effects", !effects),
    toggleMusic: () => change("music", !music),
    setVolume: (value: number) => change("volume", value),
    togglePreview: () => select(index, !playing),
    add: (files: File[]) => {
      if (library.add(files) && !library.songs.length) select(0, false);
    },
    select, step, switchList, remove,
  };
}
