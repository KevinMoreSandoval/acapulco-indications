import { ClipboardCheck, FilePenLine, FlaskConical } from "lucide-react";
import { DSAKpiCard } from "@/shared/components";
import type { LaboratoryDashboardMetrics } from "../../types/dashboard";
import styles from "./dashboard-kpis.module.css";

const numberFormatter = new Intl.NumberFormat("es-PE");

export default function LaboratoryDashboardKpis({ metrics }: { metrics?: LaboratoryDashboardMetrics }) {
  return (
    <section className={styles.grid} aria-label="Indicadores del laboratorio" aria-busy={!metrics}>
      <DSAKpiCard label="Pruebas totales" value={metrics ? numberFormatter.format(metrics.totalTests) : "—"}
        description={metrics ? "Pruebas registradas en el catálogo" : "Cargando pruebas"} icon={<FlaskConical size={20} />} />
      <DSAKpiCard label="Pruebas publicadas" value={metrics ? numberFormatter.format(metrics.publishedTests) : "—"}
        description="Disponibles para consulta de indicaciones" icon={<ClipboardCheck size={20} />} />
      <DSAKpiCard label="Pruebas en borrador" value={metrics ? numberFormatter.format(metrics.draftTests) : "—"}
        description="Pendientes de publicar" icon={<FilePenLine size={20} />} />
    </section>
  );
}
