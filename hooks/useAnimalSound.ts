import { useEffect, useRef, useState } from "react";
import type { Animal } from "@/lib/animalCards";

type Sound = "names" | Animal["audio"] | "questions" | "cues";

export function useAnimalSound() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<Sound | "error" | null>(null);

  useEffect(() => {
    return () => {
      audio.current?.pause();
      audio.current = null;
    };
  }, []);

  function stop() {
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  }

  function play(sound: Sound, id: string) {
    audio.current?.pause();
    const clip = new Audio(`/animals/${sound}/${id}.mp3`);
    audio.current = clip;
    setPlaying(sound);

    function finish(result: "error" | null) {
      if (audio.current !== clip) return;
      audio.current = null;
      setPlaying(result);
    }

    clip.onended = () => finish(null);
    clip.onerror = () => finish("error");
    clip.play().catch(() => finish("error"));
  }

  function toggle(sound: Sound, id: string) {
    if (playing === sound) stop();
    else play(sound, id);
  }

  return { playing, play, stop, toggle };
}
