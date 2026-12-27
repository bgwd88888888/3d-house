import { useEffect, useMemo, useState } from "react";
import { loadMusicFiles, storeMusicFiles } from "@/lib/kart/musicLibrary";
import { addMusicFiles, localSongs } from "@/lib/kart/playlist";

export function useMusicLibrary() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState("");
  const songs = useMemo(() => localSongs(files), [files]);

  useEffect(() => {
    let alive = true;
    loadMusicFiles().then(saved => {
      if (alive) setFiles(addMusicFiles([], saved));
    }).catch(() => {
      if (alive) setNotice("本机存储不可用，导入的音乐仅本次有效。");
    }).finally(() => {
      if (alive) setBusy(false);
    });
    return () => { alive = false; };
  }, []);

  function save(next: File[]) {
    setFiles(next);
    setBusy(true);
    storeMusicFiles(next).catch(() => setNotice("本次歌单变更未能保存在当前浏览器。"))
      .finally(() => setBusy(false));
  }

  function add(selected: File[]) {
    const next = addMusicFiles(files, selected);
    const added = next.length - files.length;
    setNotice(added === selected.length ? "" : "已跳过重复、超出上限或不支持的文件。");
    if (added) save(next);
    return added;
  }

  function remove(index: number) {
    setNotice("");
    save(files.filter((_, i) => i !== index));
  }

  return { songs, busy, notice, add, remove };
}
