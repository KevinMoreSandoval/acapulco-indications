import { Archive, CircleCheck, FilePenLine } from "lucide-react";
import type { LaboratoryAnalysis } from "@/features/tests/types/analysis";
import styles from "./analysis-status.module.css";

export default function AnalysisStatus({ status, archivedAt, appearance = "badge" }: { status: LaboratoryAnalysis["status"]; archivedAt?: string | null; appearance?: "badge" | "plain" }) {
  const published = status === "PUBLISHED";
  const Icon = archivedAt ? Archive : published ? CircleCheck : FilePenLine;
  return <span className={`${appearance === "plain" ? styles.plain : styles.badge} ${archivedAt ? styles.archived : published ? styles.published : styles.draft}`}>
    <Icon size={appearance === "plain" ? 18 : 15} aria-hidden="true" />{archivedAt ? "Archivada" : published ? "Publicada" : "Borrador"}
  </span>;
}
