import { icon } from "./icons.mjs";

function favorite(game, saved) {
  const label = (saved ? "取消收藏" : "收藏") + game.title;
  return `<button class="round favorite" title="${label}" aria-label="${label}" data-favorite="${game.slug}" aria-pressed="${saved}">${icon("heart")}</button>`;
}

export function headline(game) {
  const split = game.english.lastIndexOf(" ");
  const logo = split < 0 ? game.english : `${game.english.slice(0, split)} <em>${game.english.slice(split + 1)}</em>`;
  return `<h1>${logo}</h1><div class="subtitle"><strong>${game.title}</strong><span>${game.mode}</span></div>
    <p>${game.tagline}</p>`;
}

export function card(game, saved) {
  return `<article class="card">
    <a class="cover" href="./${game.slug}/" aria-label="开始${game.title}">
      <img src="./art/${game.slug}.webp" alt="" width="768" height="432" loading="lazy">
      <span>${icon("play")}</span>
    </a>
    ${favorite(game, saved)}
    <button class="card-info" data-details="${game.slug}" aria-label="${game.title}游戏详情">
      <span><strong>${game.title}</strong><small>${game.category}<i></i>${game.mode}</small></span>
      ${icon("next")}
    </button>
  </article>`;
}

export function detail(game, saved) {
  return `<button class="round close" aria-label="关闭详情" autofocus>${icon("close")}</button>
    <img class="poster" src="./art/${game.slug}.webp" alt="">
    <div class="detail-body">
      <small>${game.english}</small>
      <h2 id="game-name">${game.title}</h2>
      <p>${game.summary}</p>
      <div class="record" hidden>${icon("cup")}<span></span></div>
      <h3>操作指南</h3>
      <dl>${game.controls.map(([key, action]) => `<div><dt>${key}</dt><dd>${action}</dd></div>`).join("")}</dl>
      <p class="hint">${game.touch}</p>
      <div class="actions">
        <a class="primary" href="./${game.slug}/">${icon("play")}开始游戏</a>
        ${favorite(game, saved)}
        <button class="round copy" aria-label="复制游戏链接" title="复制游戏链接">${icon("link")}</button>
      </div>
      <input type="text" aria-label="游戏链接" readonly hidden>
      <span class="copy-status" role="status"></span>
    </div>`;
}
