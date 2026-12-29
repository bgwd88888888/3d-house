import { games, featured, selectGames, categories } from "./catalog.mjs";
import { readList, orderByList, saveList, toggleItem } from "./library.mjs";
import { icon } from "./icons.mjs";
import { card } from "./views.mjs";
import { mountSpotlight } from "./spotlight.mjs";
import { showDetails } from "./modal.mjs";

const $ = selector => document.querySelector(selector);
const grid = $(".cards");
const search = $(".search input");
const nav = document.querySelectorAll("[data-view]");
const names = { home: "全部游戏", favorites: "我的收藏", recent: "最近玩过" };
const empty = {
  favorites: ["还没有收藏游戏", "点一下游戏封面上的爱心，就能把它放在这里。"],
  recent: ["还没有游玩记录", "打开一款游戏后，就能在这里找到它。"],
  search: ["没找到匹配的游戏", "试试其他名称、类型或玩法。"],
};
let category = "全部";
let view = "home";
let timer;

function notify(text) {
  const toast = $(".toast");
  toast.textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => { toast.textContent = ""; }, 2000);
}

function render() {
  const query = search.value.trim();
  const home = view === "home";
  const saved = readList("favorites");
  const list = home ? games : orderByList(games, readList(view));
  const selection = selectGames(list, { category, query });
  $(".hero").hidden = !home || !!query || category !== "全部";
  $("#section-title").textContent = query ? "搜索结果" : names[view];
  $("#count").textContent = String(selection.length).padStart(2, "0");
  $("#filters").hidden = !home;
  $("#clear").hidden = view !== "recent" || !list.length || !!query;
  for (const button of $("#filters").children) button.setAttribute("aria-pressed", String(button.textContent === category));
  grid.innerHTML = selection.map(game => card(game, saved.includes(game.slug))).join("");
  $(".empty").hidden = !!selection.length;
  if (!selection.length) {
    const [title, hint] = empty[query || home ? "search" : view];
    $(".empty h3").textContent = title;
    $(".empty p").textContent = hint;
  }
}

function navigate() {
  const hash = location.hash.slice(1);
  view = Object.hasOwn(names, hash) ? hash : "home";
  for (const link of nav) {
    if (link.dataset.view === view) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  category = "全部";
  search.value = "";
  render();
  window.scrollTo(0, 0);
}

function changeFavorite(slug) {
  const updated = toggleItem(readList("favorites"), slug);
  const stored = saveList("favorites", updated);
  const saved = updated.includes(slug);
  const game = games.find(item => item.slug === slug);
  const label = (saved ? "取消收藏" : "收藏") + game.title;
  for (const button of document.querySelectorAll(`[data-favorite="${slug}"]`)) {
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", label);
    button.title = label;
  }
  if (view === "favorites") render();
  const message = stored ? (saved ? "已添加到收藏" : "已取消收藏") : "浏览器限制存储，更改仅本页有效";
  if ($("#details").open) $(".copy-status").textContent = message;
  else notify(message);
}

document.querySelectorAll("[data-icon]").forEach(slot => slot.outerHTML = icon(slot.dataset.icon));
mountSpotlight($(".hero"), featured, showDetails);
for (const name of categories) {
  const button = document.createElement("button");
  button.textContent = name;
  button.addEventListener("click", () => {
    category = name;
    render();
  });
  $("#filters").append(button);
}
document.addEventListener("click", e => {
  const button = e.target.closest("button");
  if (button?.dataset.favorite) changeFavorite(button.dataset.favorite);
  if (button?.dataset.details) showDetails(games.find(game => game.slug === button.dataset.details));
});
$(".random").addEventListener("click", () => {
  const selected = games[Math.floor(Math.random() * games.length)];
  location.assign(`./${selected.slug}/`);
});
$("#clear").addEventListener("click", () => $("#confirm").showModal());
$("#confirm").addEventListener("close", () => {
  if ($("#confirm").returnValue !== "clear") return;
  $("#confirm").returnValue = "";
  saveList("recent", []);
  render();
});
$("#reset").addEventListener("click", () => {
  if (view === "home") navigate();
  else location.hash = "home";
});
for (const link of nav) link.addEventListener("click", () => {
  if (link.dataset.view === view) navigate();
});
search.addEventListener("input", render);
document.addEventListener("keydown", e => {
  if ($("dialog[open]") || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "/" && e.target !== search) {
    e.preventDefault();
    search.focus();
  }
  if (e.key === "Escape" && e.target === search) {
    search.value = "";
    search.blur();
    render();
  }
});
window.addEventListener("hashchange", navigate);
window.addEventListener("pageshow", e => {
  if (!e.persisted) return;
  $("#details").close();
  render();
});
window.addEventListener("storage", render);
navigate();
