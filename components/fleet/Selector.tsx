export function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

type Props<T> = {
  label: string;
  items: readonly T[];
  selected: T;
  onSelect: (item: T) => void;
};

export function Selector<T extends { label: string; icon?: string }>({ label, items, selected, onSelect }: Props<T>) {
  return (
    <nav aria-label={label}>
      {items.map((item) => (
        <button key={item.label} aria-pressed={item === selected} onClick={() => onSelect(item)}>
          {item.icon && <Icon path={item.icon} />}
          {item.label}
        </button>
      ))}
    </nav>
  );
}
