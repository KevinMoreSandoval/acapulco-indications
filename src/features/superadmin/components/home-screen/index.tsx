import type { SuperadminDashboardMetrics } from "../../types/dashboard";
import DashboardKpis from "../dashboard-kpis";
import DashboardCharts from "../dashboard-charts";
import styles from "./home-screen.module.css";

export default function SuperadminHomeScreen({ metrics }: { metrics: SuperadminDashboardMetrics }) {
  return (
    <section className={styles.home} aria-labelledby="superadmin-title">
      <header className={styles.heading}>
        <h1 id="superadmin-title">Dashboard</h1>
        <p>Vista general del sistema.</p>
      </header>
      <section className={styles.metrics} aria-label="Indicadores del sistema">
        <DashboardKpis metrics={metrics} />
      </section>
      <DashboardCharts metrics={metrics} />
      <p className={styles.sessionNotice} role="status">Has iniciado sesión correctamente.</p>
    </section>
  );
}
