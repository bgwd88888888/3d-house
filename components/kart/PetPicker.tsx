import type { CSSProperties } from "react";
import type { Game } from "@/hooks/kart/useKart";
import { NO_PET, PETS } from "@/lib/kart/pets";
import { Primary, Tool } from "./Controls";
import { Icon } from "./Icon";
import garage from "./garage.module.css";
import ui from "./pets.module.css";

function portrait(id: number) {
  return { backgroundImage: `url(/games/kart/pets/${PETS[id].id}.webp)` };
}

export function PetButton({ game }: { game: Game }) {
  const { active, preview } = game.pet;
  return (
    <button type="button" aria-label="飞行宠物" aria-pressed={preview !== undefined} onClick={game.togglePets}>
      <i className={ui.mini} data-off={preview === undefined && active === NO_PET}
        style={portrait(preview ?? (active === NO_PET ? 0 : active))} />
      {preview === undefined ? "宠物" : "返回车库"}
    </button>
  );
}

export function PetTitle({ game, id }: { game: Game; id: number }) {
  const { name, color, species } = PETS[id];
  return (
    <div className={garage.model} aria-live="polite">
      <h2>{name} <b className={ui.species} style={{ color }}>{species}</b></h2>
      <div className={garage.arrows}>
        <Tool icon="left" label="上一只宠物" action={() => game.pet.step(-1)} />
        <Tool icon="right" label="下一只宠物" action={() => game.pet.step(1)} />
      </div>
    </div>
  );
}

export function PetPicker({ game, selected }: { game: Game; selected: number }) {
  const { active, inspect, close, equip } = game.pet;
  return (
    <section className={garage.choose} aria-label="飞行宠物">
      <div className={ui.panel}>
        <header><h2>飞行宠物 <small>{String(PETS.length).padStart(2, "0")}</small></h2><Tool icon="close" label="关闭宠物选择" action={close} /></header>
        <div className={ui.cards}>
          {PETS.map(({ name, id, species, color }, i) => (
            <button type="button" key={id} style={{ "--petColor": color } as CSSProperties} onClick={() => inspect(i)} aria-pressed={selected === i}
              aria-label={`${name} · ${species}${i === active ? " · 跟随中" : ""}`}>
              <i style={portrait(i)} /><strong>{name}</strong>
              {i === active && <span><Icon name="check" size={14} /></span>}
            </button>
          ))}
        </div>
        <footer>
          <button type="button" className={ui.none} aria-pressed={active === NO_PET} onClick={() => equip(NO_PET)}>不携带</button>
          <Primary label={active === selected ? "完成" : "带它出发"} action={() => equip()} />
        </footer>
      </div>
    </section>
  );
}
