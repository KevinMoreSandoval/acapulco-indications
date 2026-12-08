import { useId, type ReactNode } from "react";
import styles from "./chart-card.module.css";

type ChartCardProps = { title: string; description: string; footer: string; children: ReactNode };

export default function ChartCard({ title, description, footer, children }: ChartCardProps) {
  const titleId = useId();
  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <header className={styles.heading}>
        <h2 id={titleId}>{title}</h2>
        <p>{description}</p>
      </header>
      <div className={styles.content}>{children}</div>
      <p className={styles.footer}>{footer}</p>
    </section>
  );
}
