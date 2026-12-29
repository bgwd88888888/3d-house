import { headline } from "./views.mjs";

export function mountSpotlight(root, games, showDetails) {
  let index = 0;
  const art = root.querySelector("img");
  const steps = root.querySelector(".steps");

  function select(next) {
    index = (next + games.length) % games.length;
    const game = games[index];
    root.dataset.game = game.slug;
    art.src = `./art/${game.slug}-hero.webp`;
    root.querySelector("#headline").innerHTML = headline(game);
    root.querySelector("#launch").href = `./${game.slug}/`;
    Array.from(steps.children).forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  }

  games.forEach((game, i) => {
    const button = document.createElement("button");
    button.setAttribute("aria-label", "推荐 " + game.title);
    button.addEventListener("click", () => select(i));
    steps.append(button);
  });
  root.querySelector("#previous").addEventListener("click", () => select(index - 1));
  root.querySelector("#next").addEventListener("click", () => select(index + 1));
  root.querySelector("#about").addEventListener("click", () => showDetails(games[index]));
  let start;
  root.addEventListener("touchstart", e => { start = e.touches[0]; }, { passive: true });
  root.addEventListener("touchend", e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.4)) select(index + (dx > 0 ? -1 : 1));
    start = null;
  });
  select(0);
}
