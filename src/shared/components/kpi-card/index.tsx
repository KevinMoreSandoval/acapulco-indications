import type { ReactNode } from "react";
import styles from "./kpi-card.module.css";

export type KpiCardProps = {
  label: string;
  value: string | number;
  description: string;
  icon?: ReactNode;
};

export default function KpiCard({ label, value, description, icon }: KpiCardProps) {
  return (
    <article className={styles.card} aria-label={label}>
      <div className={styles.body}>
        <div className={styles.heading}>
          <h2>{label}</h2>
          {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
        </div>
        <p className={styles.value}>{value}</p>
      </div>
      <p className={styles.description}>{description}</p>
    </article>
  );
}
