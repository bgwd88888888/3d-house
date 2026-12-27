import { difficulties, type Difficulty } from "../battle/rules";
import type { Battle } from "../battle/battle";
import { savePreferences, type Preferences } from "./preferences";

export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

type MenuActions = {
  start: () => void; resume: () => void; pause: () => void; home: () => void; settings: () => void;
};

export function createMenu(prefs: Preferences, actions: MenuActions) {
  const menu = byId("menu"), sheet = byId<HTMLDialogElement>("sheet");
  const close = byId("closeSheet");
  let paused = false;
  const save = () => savePreferences(prefs);
  function choose(icon: string, label: string, values: string[], index: number, set: (n: number) => void, loop = true) {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = '<svg><use href="#' + icon + '"/></svg>' + label +
      '<div class="choice"><button aria-label="减少' + label + '"><svg><use href="#next"/></svg></button><span></span>' +
      '<button aria-label="增加' + label + '"><svg><use href="#next"/></svg></button></div>';
    const [minus, plus] = row.querySelectorAll("button");
    const output = row.querySelector("span")!;
    function update(step: number) {
      index = (index + step + values.length) % values.length;
      output.textContent = values[index];
      minus.disabled = !loop && index === 0;
      plus.disabled = !loop && index === values.length - 1;
      set(index);
      if (step) save();
    }
    minus.onclick = () => update(-1);
    plus.onclick = () => update(1);
    update(0);
    byId("setup").append(row);
  }
  choose("flag", "作战模式", ["六波战役", "无尽坚守"], Number(prefs.mode === "endless"), i => {
    prefs.mode = i ? "endless" : "campaign";
    byId("objective").textContent = i ? "持续进攻" : "六波进攻";
  });
  choose("rank", "战斗难度", difficulties, prefs.difficulty, i => prefs.difficulty = i as Difficulty);
  choose("crew", "战友人数", Array.from({length: 9}, (_, i) => i + " 人"), prefs.allies, i => prefs.allies = i, false);
  for (let i = 0; i < 39; i++) {
    const spark = document.createElement("i");
    spark.style.left = Math.random() * 90 + "%";
    spark.style.animationDelay = -Math.random() * 14 + "s";
    spark.style.animationDuration = 5 + Math.random() * 10 + "s";
    byId("embers").append(spark);
  }
  const keys = matchMedia("(pointer:coarse)").matches ?
    [["转动视角", "滑动屏幕或开火键"], ["切换瞄准", "轻触瞄准"], ["躲避并回血", "按住掩护"]] :
    [["射击 / 瞄准", "左键 / 按住右键或 Q"], ["机枪 / 步枪 / 狙击枪", "1 / 2 / 3 或滚轮"], ["左右移动 / 换弹", "A D / R"],
      ["蹲下掩护并回血", "按住空格或 C"], ["投手榴弹 / 呼叫空袭", "G / F"], ["暂停", "Esc / P"]];
  byId("guideKeys").innerHTML = keys.map(([action, key]) => "<div>" + action + "<kbd>" + key + "</kbd></div>").join("");
  for (const name of ["volume", "sensitivity"] as const) {
    const slider = byId<HTMLInputElement>(name);
    slider.value = String(prefs[name]);
    const value = slider.nextElementSibling!;
    value.textContent = slider.value + "%";
    slider.oninput = () => {
      prefs[name] = slider.valueAsNumber;
      value.textContent = slider.value + "%";
      save(); actions.settings();
    };
  }
  const quality = byId<HTMLSelectElement>("quality"), fps = byId<HTMLInputElement>("fps");
  quality.value = prefs.quality;
  quality.onchange = () => { prefs.quality = quality.value as Preferences["quality"]; save(); actions.settings(); };
  fps.checked = prefs.fps;
  fps.onchange = () => { prefs.fps = fps.checked; save(); };
  const fullscreen = byId("fullscreen");
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  function panel(id: "pause" | "settings" | "guide" | "end") {
    for (const p of sheet.querySelectorAll("section")) p.hidden = p.id !== id + "Panel";
    close.hidden = id === "pause" || id === "end";
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  function dismiss() {
    if (!close.hidden) {
      if (paused) panel("pause"); else sheet.close();
    }
  }
  function show() {
    sheet.close();
    paused = false;
    menu.hidden = false;
    byId("game").hidden = true;
    byId("best").hidden = prefs.best === 0;
    byId("best").textContent = "最高得分   " + prefs.best;
  }
  sheet.oncancel = e => { e.preventDefault(); dismiss(); };
  close.onclick = dismiss;
  byId("start").onclick = byId("retry").onclick = actions.start;
  byId("resume").onclick = actions.resume;
  byId("pause").onclick = actions.pause;
  byId("home").onclick = byId("retreat").onclick = actions.home;
  byId("settings").onclick = byId("pauseSettings").onclick = () => panel("settings");
  byId("guide").onclick = byId("pauseGuide").onclick = () => panel("guide");
  show();
  return {
    show,
    pause() { paused = true; panel("pause"); },
    hide() { sheet.close(); menu.hidden = true; byId("game").hidden = false; },
    finish(game: Battle) {
      const won = game.phase === "won";
      byId("outcome").textContent = won ? "防守胜利" : "阵地失守";
      byId("reason").textContent = won ? "六波进攻已击退，石桥村守住了。" : game.hp <= 0 ? "你已阵亡。下次受伤时，记得蹲下掩护恢复生命。" : "敌军突破了最后一道防线。";
      byId("resultWave").textContent = difficulties[game.options.difficulty] + "   /   第 " + game.wave + " 波";
      const accuracy = Math.round(game.hits / Math.max(1, game.shots) * 100);
      const rows = [["得分", game.score], ["击倒", game.kills], ["战友击倒", game.assists], ["爆头", game.headshots], ["命中率", accuracy + "%"], ["坚守时间", Math.floor(game.time) + " 秒"]];
      byId("report").innerHTML = rows.map(([name, value]) => "<div><b>" + value + "</b>" + name + "</div>").join("");
      prefs.best = Math.max(game.score, prefs.best);
      save();
      panel("end");
    },
  };
}
