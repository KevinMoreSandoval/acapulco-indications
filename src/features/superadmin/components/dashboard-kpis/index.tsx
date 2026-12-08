import { ChartNoAxesColumnIncreasing, ClipboardCheck, FlaskConical, Users } from "lucide-react";
import { DSAKpiCard } from "@/shared/components";
import type { SuperadminDashboardMetrics } from "../../types/dashboard";
import styles from "./dashboard-kpis.module.css";

type DashboardKpisProps = { metrics?: SuperadminDashboardMetrics };
const numberFormatter = new Intl.NumberFormat("es-PE");

export default function DashboardKpis({ metrics }: DashboardKpisProps) {
  return (
    <div className={styles.grid}>
      <DSAKpiCard label="Pruebas totales" value={metrics ? numberFormatter.format(metrics.totalTests) : "—"}
        description={metrics ? `${numberFormatter.format(metrics.draftTests)} en borrador` : "Cargando pruebas"} icon={<FlaskConical size={20} />} />
      <DSAKpiCard label="Pruebas publicadas" value={metrics ? numberFormatter.format(metrics.publishedTests) : "—"}
        description="Disponibles para consulta pública" icon={<ClipboardCheck size={20} />} />
      <DSAKpiCard label="Usuarios activos" value={metrics ? numberFormatter.format(metrics.activeUsers) : "—"}
        description="Cuentas habilitadas en el sistema" icon={<Users size={20} />} />
      <DSAKpiCard label="Visitas a indicaciones" value={metrics ? numberFormatter.format(metrics.visitsLast30Days) : "—"}
        description="Aperturas en los últimos 30 días" icon={<ChartNoAxesColumnIncreasing size={20} />} />
    </div>
  );
}
