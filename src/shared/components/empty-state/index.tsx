import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import styles from "./empty-state.module.css";

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
  headingAs?: "h1" | "h2" | "h3";
};

export default function EmptyState({ title, description, icon, action, compact = false, className = "", headingAs: Heading = "h3" }: EmptyStateProps) {
  return (
    <div className={`${styles.empty} ${compact ? styles.compact : ""} ${className}`}>
      <span className={styles.icon} aria-hidden="true">{icon ?? <Inbox size={28} />}</span>
      <div className={styles.copy}>
        <Heading className={styles.title}>{title}</Heading>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
