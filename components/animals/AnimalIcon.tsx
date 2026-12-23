type IconName = "paw" | "land" | "sea" | "sky" | "home" | "book" | "arrow" | "speaker" | "wave" | "stop" | "close";

export function AnimalIcon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <use href={`/animals/icons.svg#${name}`} />
    </svg>
  );
}
