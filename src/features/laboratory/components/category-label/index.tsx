import type { CSSProperties } from "react";
import type { AnalysisType } from "@/features/tests/types/analysis";
import { categoryAppearance } from "../../config/category-appearance";
import styles from "./category-label.module.css";

export default function CategoryLabel({ category }: { category: AnalysisType }) {
  const { icon: Icon, color, background } = categoryAppearance(category.code);
  return <span className={styles.label} style={{ "--category-color": color, "--category-background": background } as CSSProperties}>
    <span className={styles.icon} aria-hidden="true"><Icon size={18} strokeWidth={1.8} /></span>
    <span className={styles.name}>{category.name}</span>
  </span>;
}
