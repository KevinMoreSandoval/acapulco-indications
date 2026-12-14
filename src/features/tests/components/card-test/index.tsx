import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LaboratoryAnalysis } from "../../types/analysis";
import styles from "./card-test.module.css";

export default function CardTest({ analysis }: { analysis: LaboratoryAnalysis }) {
  return (
      <Link href={`/test-indications/${analysis.id}`} prefetch={false} className={styles.card} aria-label={`Ver indicaciones de ${analysis.name}`}>
        <span>{analysis.name}</span>
        <ArrowRight size={24} aria-hidden="true" />
      </Link>
  );
}
