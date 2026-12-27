export interface Song {
  title: string;
  subtitle: string;
  source: string | File;
}

export const originals: Song[] = [
  { title: "海风超频", subtitle: "Electro Rock", source: "/games/kart/music/coast.mp3" },
  { title: "红线冲刺", subtitle: "Pop Punk", source: "/games/kart/music/redline.mp3" },
  { title: "霓虹回路", subtitle: "Electro House", source: "/games/kart/music/neon.mp3" },
  { title: "山巅追光", subtitle: "Drum & Bass", source: "/games/kart/music/summit.mp3" },
  { title: "破晓逆转", subtitle: "Electronic Rock", source: "/games/kart/music/dawn.mp3" },
  { title: "午夜环线", subtitle: "Synthwave", source: "/games/kart/music/midnight.mp3" },
  { title: "砂砾狂飙", subtitle: "Surf Punk", source: "/games/kart/music/gravel.mp3" },
  { title: "云海穿梭", subtitle: "Melodic Trance", source: "/games/kart/music/skyway.mp3" },
  { title: "雷暴弯道", subtitle: "Big Beat", source: "/games/kart/music/storm.mp3" },
  { title: "极光冲线", subtitle: "Power Metal", source: "/games/kart/music/aurora.mp3" },
];

export const classics = [
  { title: "Loves Me Not", subtitle: "t.A.T.u." },
  { title: "Never Say Goodbye", subtitle: "Mario & Nesty" },
  { title: "Girlfriend", subtitle: "Avril Lavigne" },
  { title: "Numb", subtitle: "Linkin Park" },
  { title: "Remember the Name", subtitle: "Fort Minor" },
];

function titleKey(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function localSongs(files: File[]): Song[] {
  return files.map(file => {
    const title = file.name.replace(/\.[^.]+$/, "");
    const key = titleKey(title);
    const match = classics.find(song => key === titleKey(song.title) ||
      key === titleKey(song.subtitle + song.title) || key === titleKey(song.title + song.subtitle));
    return { ...(match ?? { title, subtitle: "本地音乐" }), source: file };
  });
}

export function addMusicFiles(current: File[], selected: File[]) {
  const files = [...current];
  for (const file of selected) {
    if (files.length >= classics.length) break;
    if (!file.size || !(/\.(mp3|m4a|wav|ogg|opus|aac|flac|webm)$/i.test(file.name) || file.type.startsWith("audio/"))) continue;
    if (!files.some(item => item.name === file.name && item.size === file.size)) files.push(file);
  }
  return files;
}
