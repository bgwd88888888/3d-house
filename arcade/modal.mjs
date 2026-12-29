import { getRecord } from "./records.mjs";
import { readList } from "./library.mjs";
import { detail } from "./views.mjs";

const dialog = document.querySelector("#details");

async function copyLink() {
  const url = dialog.querySelector(".primary").href;
  const status = dialog.querySelector(".copy-status");
  try {
    await navigator.clipboard.writeText(url);
    status.textContent = "游戏链接已复制";
  } catch {
    const input = dialog.querySelector("input");
    input.hidden = false;
    input.value = url;
    input.select();
    status.textContent = "请复制选中的链接";
  }
}

export function showDetails(game) {
  dialog.innerHTML = detail(game, readList("favorites").includes(game.slug));
  let record;
  try { record = getRecord(game.slug, localStorage); } catch { /* Browser storage disabled. */ }
  if (record) {
    dialog.querySelector(".record span").textContent = "本机纪录 · " + record;
    dialog.querySelector(".record").hidden = false;
  }
  dialog.querySelector(".copy").addEventListener("click", copyLink);
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.showModal();
  dialog.scrollTop = 0;
}

dialog.addEventListener("click", e => {
  if (e.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
});
