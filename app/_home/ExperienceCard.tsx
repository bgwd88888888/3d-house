import Link from "next/link";
import styles from "./home.module.css";

export type Experience = {
  href: string;
  label: string;
  description: string;
  artwork: "cottage" | "courtyard" | "room" | "sword-flight" | "fleet" | "kungfu" | "ten-second-challenge" | "stick-catch" | "kart" | "animals";
};

export function ExperienceCard({ entry, index }: { entry: Experience; index: number }) {
  return (
    <Link className={styles.card} href={entry.href} prefetch={false} data-artwork={entry.artwork}>
      <span className={styles.cardIndex} aria-hidden="true">{String(index).padStart(2, "0")}</span>
      <svg className={styles.cardArt} viewBox="0 0 160 100" fill="none" aria-hidden="true">
        <use href={`/home/experiences.svg#${entry.artwork}`} />
      </svg>
      <div className={styles.cardCopy}>
        <h3>{entry.label}</h3>
        <p>{entry.description}</p>
      </div>
      <span className={styles.cardArrow} aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none">
          <path d="M3 8h9m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </Link>
  );
}
