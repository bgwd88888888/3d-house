import type { Game } from "@/hooks/kart/useKart";
import { useSteeringStick } from "@/hooks/kart/useSteeringStick";
import type { KeyBoxes } from "@/lib/kart/pad";
import { Icon } from "./Icon";
import ui from "./touch.module.css";

export function SteeringStick({ press, boxes }: Pick<Game, "press"> & { boxes: KeyBoxes }) {
  const { left, right } = boxes;
  const { bind, knob } = useSteeringStick(press);
  const height = Math.min(left.height, right.height);
  const width = Math.min((left.width + right.width) * 1.15, Math.abs(right.x - left.x) + (left.width + right.width) / 2);
  return (
    <button type="button" aria-label="转向摇杆" className={ui.stick} {...bind}
      style={{ left: (left.x + right.x) / 2, top: (left.y + right.y) / 2, width, height, opacity: Math.max(left.opacity, right.opacity) }}>
      <Icon name="left" size={26} />
      <i ref={knob} />
      <Icon name="right" size={26} />
    </button>
  );
}
