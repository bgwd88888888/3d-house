import { useEffect, useEffectEvent, useRef } from "react";
import type { Song } from "@/lib/kart/playlist";

export function useMusicPlayback(source: Song["source"], playing: boolean, volume: number, loop: boolean,
  onEnd: () => void, onFailure: (blocked: boolean) => void) {
  const media = useRef<HTMLAudioElement>(null);
  const ended = useEffectEvent(onEnd);
  const failed = useEffectEvent(onFailure);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    media.current = audio;
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      media.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = media.current!;
    const url = typeof source === "string" ? source : URL.createObjectURL(source);
    audio.src = url;
    return () => {
      audio.pause();
      if (typeof source !== "string") URL.revokeObjectURL(url);
    };
  }, [source]);

  useEffect(() => {
    media.current!.volume = volume / 100;
  }, [volume]);

  useEffect(() => {
    if (!playing) return;
    const audio = media.current!;
    audio.loop = loop;
    let active = true;
    function fail(blocked: boolean) {
      if (!active) return;
      active = false;
      failed(blocked);
    }
    function sync() {
      if (document.hidden) return audio.pause();
      if (!active) return;
      if (audio.error) audio.load();
      void audio.play().catch(error => {
        if (error.name !== "AbortError") fail(error.name === "NotAllowedError");
      });
    }
    audio.onended = () => { if (active) ended(); };
    audio.onerror = () => fail(false);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      active = false;
      audio.onended = audio.onerror = null;
      document.removeEventListener("visibilitychange", sync);
      audio.pause();
    };
  }, [playing, source, loop]);
}
