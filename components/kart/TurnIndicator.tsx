import ui from "./hud.module.css";

function TurnArrow({ angle }: { angle: number }) {
  const hairpin = Math.abs(angle) > 2.15;
  const direction = angle > 0 ? "右" : "左";
  return (
    <svg width="45" height="39" viewBox="0 0 46 40" data-urgent={Math.abs(angle) > 1.12}
      style={{ transform: angle < 0 ? "scaleX(-1)" : undefined }}
      aria-label={`前方${direction}${hairpin ? "回头弯" : "弯"}`}>
      <path d={hairpin ? "M7 38V17A13 13 0 0 1 33 17V29" : "M9 38V24Q9 12 21 12H33"}
        stroke="currentColor" strokeWidth="8" fill="none" />
      <path d={hairpin ? "M21 24H45L33 40Z" : "M27 0 45 12 27 24Z"} fill="currentColor" />
    </svg>
  );
}

export function TurnIndicator({ turn, following }: { turn: number; following: number }) {
  return (
    <div className={ui.turn}>
      <TurnArrow angle={turn} />
      {!!following && <TurnArrow angle={following} />}
    </div>
  );
}
