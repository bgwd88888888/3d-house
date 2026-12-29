import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { games, featured } from "../../arcade/catalog.mjs";

export async function prepareArt(root, site) {
  const art = join(site, "art");
  const originals = join(root, "public/games/arcade");
  mkdirSync(art);
  for (const file of ["tomorrow.woff2", "OFL.txt", "kart-hero.webp"]) {
    copyFileSync(join(originals, file), join(art, file));
  }
  const images = {
    riftline: join(site, "riftline/cover.webp"),
    trench: join(site, "trench/cover.webp"),
    "zero-rush": join(site, "zero-rush/art/key1.webp"),
    duel: join(root, "public/games/duel/hero0.webp"),
  };
  for (const game of games) {
    const source = images[game.slug] ?? join(originals, game.slug + ".webp");
    await sharp(source).resize(768, 432, { position: game.slug === "duel" ? "north" : "centre" })
      .webp({ quality: 82 }).toFile(join(art, game.slug + ".webp"));
    if (featured.includes(game) && game.slug !== "kart") {
      await sharp(source).resize({ width: 1520, withoutEnlargement: true })
        .webp({ quality: 85 }).toFile(join(art, game.slug + "-hero.webp"));
    }
  }
}
