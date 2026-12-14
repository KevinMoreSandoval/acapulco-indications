import Link from "next/link";
import { ArrowLeft, ChevronDown, FileText, ListChecks, TestTube } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";
import type { AnalysisDetail, AnalysisSection } from "../../types/analysis";
import AnalysisViewTracker from "../analysis-view-tracker";
import styles from "./analysis-detail.module.css";

const presentation = {
  conditions: { title: "¿Cuándo hacerlo?", introduction: "Este examen es útil en varias situaciones. Puede pedirlo un médico o también se puede realizar por control personal. Se recomienda cuando hay:", icon: null },
  indications: { title: "Preparación para el examen", introduction: "Para este examen:", icon: ListChecks },
  samples: { title: "Tipo de muestra", introduction: "Muestras utilizadas para este examen:", icon: TestTube },
  interpretations: { title: "¿Cómo interpretar los resultados?", introduction: "Los valores pueden variar según la edad, estilo de vida y estado de salud. De manera general:", icon: null },
} as const;

function SectionCard({ section }: { section: AnalysisSection }) {
  const { title, introduction, icon: Icon } = presentation[section.key];
  return <details className={`${styles.section} ${styles[section.key]}`} open={section.key !== "samples"}>
    <summary className={styles.summary}>
      {Icon && <Icon className={styles.sectionIcon} size={19} aria-hidden="true" />}
      <h2>{title}</h2>
      <ChevronDown className={styles.chevron} size={20} aria-hidden="true" />
    </summary>
    <div className={styles.content}>
      {section.items.length ? <>
        <p className={styles.introduction}>{introduction}</p>
        <ul>{section.items.map(item => <li key={item.id}>{item.text}</li>)}</ul>
      </> : <DSAEmptyState compact icon={<FileText size={24} />} title="Sin información registrada" description="Todavía no se ha agregado contenido a esta sección." />}
    </div>
  </details>;
}

export default function AnalysisDetailScreen({ analysis, sections }: AnalysisDetail) {
  const conditions = sections.find(section => section.key === "conditions");
  const interpretations = sections.find(section => section.key === "interpretations");
  const preparation = sections.find(section => section.key === "indications");
  const samples = sections.find(section => section.key === "samples");
  return (
    <article className={styles.detail}>
      <header className={styles.heading}>
        <Link className={styles.back} href="/test-indications" aria-label="Volver a las pruebas" title="Volver a las pruebas"><ArrowLeft size={20} aria-hidden="true" /></Link>
        <h1>{analysis.name}</h1>
      </header>
      <details className={`${styles.section} ${styles.overview}`} open>
        <summary className={styles.summary}>
          <h2>¿Qué es?</h2>
          <ChevronDown className={styles.chevron} size={20} aria-hidden="true" />
        </summary>
        <div className={styles.content}>
          {analysis.description ? <p className={styles.description}>{analysis.description}</p>
            : <DSAEmptyState compact icon={<FileText size={24} />} title="Sin descripción registrada" description="Todavía no se ha agregado una descripción de esta prueba." />}
        </div>
      </details>
      {conditions && <SectionCard section={conditions} />}
      <aside className={styles.sidebar} aria-label="Información para realizar el examen">
        {samples && <SectionCard section={samples} />}
        {preparation && <SectionCard section={preparation} />}
      </aside>
      {interpretations && <SectionCard section={interpretations} />}
      <AnalysisViewTracker key={analysis.id} analysisId={analysis.id} />
    </article>
  );
}
