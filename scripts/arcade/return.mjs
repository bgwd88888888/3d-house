// Keep the control separate from each game's styles and input handlers.
export function installReturnLink() {
  const host = document.createElement("div");
  host.style.cssText = "all:initial; position:fixed; z-index:2147483646; top:45%; left:0";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>
    a { display:flex; align-items:center; height:42px; padding:0 6px 0 max(9px,env(safe-area-inset-left));
        background:#080d18b5; border:1px solid #ffffff4d; border-left:0; border-radius:0 12px 12px 0;
        opacity:.65; color:white; text-decoration:none; font:600 13px/1 system-ui,sans-serif; white-space:nowrap;
        transition:opacity .18s; -webkit-tap-highlight-color:transparent; touch-action:manipulation }
    a:hover,a:focus-visible { opacity:1; color:#bafa39 }
    span { overflow:hidden; width:0; transition:width .18s }
    a:hover span,a:focus-visible span { width:64px }
    @media(max-height:500px){a{height:34px; padding-inline:4px}}
  </style>
  <a href="/" title="返回游戏大厅" aria-label="返回游戏大厅">
    <svg viewBox="0 0 20 20" width="16" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 4-6 6 6 6"/></svg>
    <span>返回大厅</span>
  </a>`;
  for (const event of ["pointerdown", "pointerup", "click", "touchstart", "touchend"]) {
    shadow.querySelector("a").addEventListener(event, e => e.stopPropagation());
  }
  function update() {
    host.style.display = document.pointerLockElement || document.fullscreenElement ? "none" : "block";
  }
  document.addEventListener("pointerlockchange", update);
  document.addEventListener("fullscreenchange", update);
  document.body.append(host);
  update();
}
