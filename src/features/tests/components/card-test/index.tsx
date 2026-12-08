import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import type { LaboratoryAnalysis } from "../../types/analysis";
import styles from "./card-test.module.css";

export default function CardTest({ analysis, categoryName }: { analysis: LaboratoryAnalysis; categoryName?: string }) {
  return (
    <article className={styles.card}>
      <div className={styles.category}><FlaskConical size={18} aria-hidden="true" />{categoryName ?? "Laboratorio"}</div>
      <h3>{analysis.name}</h3>
      {analysis.description && <p>{analysis.description}</p>}
      <Link href={`/test-indications/${analysis.id}`} prefetch={false} aria-label={`Ver indicaciones de ${analysis.name}`}>
        Ver indicaciones <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </article>
  );
}
