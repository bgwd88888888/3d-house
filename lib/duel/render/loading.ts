import { arena, portrait, poses, type Match, type Pair } from "../roster";

export type ArtSet = { background: HTMLImageElement; faces: Pair<HTMLImageElement>; sheets: Pair<HTMLImageElement> };

function load(url: string) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image);
}

export async function loadArt({stage, picks}: Match): Promise<ArtSet> {
  const [background, faces, sheets] = await Promise.all([
    load(arena(stage)),
    Promise.all([load(portrait(picks[0])), load(portrait(picks[1]))]),
    Promise.all([load(poses(picks[0])), load(poses(picks[1]))]),
  ]);
  return {background, faces, sheets};
}
