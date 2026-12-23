import { useEffect, useRef, useState } from "react";

export type Sound = "names" | "calls";

export function useAnimalSound(animalId: string) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<Sound | "error" | null>(null);

  useEffect(() => {
    return () => {
      audio.current?.pause();
      audio.current = null;
    };
  }, [animalId]);

  function toggle(sound: Sound) {
    audio.current?.pause();
    audio.current = null;
    if (playing === sound) {
      setPlaying(null);
      return;
    }

    const clip = new Audio(`/animals/${sound}/${animalId}.mp3`);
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

  return { playing, toggle };
}
