import type { LaboratoryDashboardMetrics } from "../../types/dashboard";
import LaboratoryDashboardKpis from "../dashboard-kpis";
import styles from "./home-screen.module.css";

export default function LaboratoryHomeScreen({ metrics }: { metrics?: LaboratoryDashboardMetrics }) {
  return (
    <section className={styles.home} aria-labelledby="laboratory-title">
      <header className={styles.heading}>
        <h1 id="laboratory-title">Administración de laboratorio</h1>
        <p>Revisa el estado del catálogo de pruebas del laboratorio.</p>
      </header>
      <LaboratoryDashboardKpis metrics={metrics} />
    </section>
  );
}
