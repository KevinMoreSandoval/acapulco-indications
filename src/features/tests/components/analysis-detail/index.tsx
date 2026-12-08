import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";
import type { AnalysisDetail } from "../../types/analysis";
import AnalysisViewTracker from "../analysis-view-tracker";
import styles from "./analysis-detail.module.css";

export default function AnalysisDetailScreen({ analysis, sections }: AnalysisDetail) {
  return (
    <article className={styles.detail}>
      <Link className={styles.back} href="/test-indications"><ArrowLeft size={18} aria-hidden="true" />Volver a las pruebas</Link>
      <header className={styles.heading}>
        <p>Indicaciones de laboratorio</p>
        <h1>{analysis.name}</h1>
        {analysis.description && <p className={styles.description}>{analysis.description}</p>}
      </header>
      <div className={styles.sections}>
        {sections.map(section => (
          <section key={section.title} className={styles.section} aria-label={section.title}>
            <h2>{section.title}</h2>
            {section.items.length ? <ol>{section.items.map(item => <li key={item.id}>{item.text}</li>)}</ol>
              : <DSAEmptyState compact icon={<FileText size={24} />} title="Sin información registrada" description="Todavía no se ha agregado contenido a esta sección." />}
          </section>
        ))}
      </div>
      <AnalysisViewTracker key={analysis.id} analysisId={analysis.id} />
    </article>
  );
}
