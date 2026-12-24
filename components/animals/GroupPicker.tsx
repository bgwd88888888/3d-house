import { animalGroups, type AnimalGroup } from "@/lib/animalCards";
import { AnimalDialog } from "./AnimalDialog";
import { AnimalIcon } from "./AnimalIcon";
import { AnimalPortrait } from "./AnimalPortrait";
import styles from "./animals.module.css";

type Props = {
  group: AnimalGroup;
  onSelect: (group: AnimalGroup) => void;
};

export function GroupPicker({ group, onSelect }: Props) {
  return (
    <div className={styles.picker}>
      <AnimalDialog title="选择分类" trigger={<>{group.label}<AnimalIcon name="arrow" /></>}>
        <form className={styles.groups} method="dialog">
          {animalGroups.map((item) => (
            <button key={item.label} aria-pressed={group === item} onClick={() => onSelect(item)}>
              <AnimalPortrait animal={item.animals[0]} />
              {item.label}
            </button>
          ))}
        </form>
      </AnimalDialog>
    </div>
  );
}
