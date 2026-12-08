import Link from "next/link";
import { ArrowUpRight, BookOpenText, FlaskConical } from "lucide-react";
import type { LaboratoryDashboardMetrics } from "../../types/dashboard";
import LaboratoryDashboardKpis from "../dashboard-kpis";
import styles from "./home-screen.module.css";

const modules = [
  { title: "Pruebas", description: "Accede al módulo de pruebas de laboratorio.", href: "/admin/pruebas", icon: FlaskConical },
  { title: "Consultar indicaciones", description: "Revisa las indicaciones y la preparación para cada prueba.", href: "/test-indications", icon: BookOpenText },
];

export default function LaboratoryHomeScreen({ metrics }: { metrics?: LaboratoryDashboardMetrics }) {
  return (
    <section className={styles.home} aria-labelledby="laboratory-title">
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Panel de laboratorio</p>
        <h1 id="laboratory-title">Administración de laboratorio</h1>
        <p>Revisa el estado del catálogo y accede a las herramientas de trabajo del laboratorio.</p>
      </header>
      <LaboratoryDashboardKpis metrics={metrics} />
      <div className={styles.modules}>
        {modules.map(({ title, description, href, icon: Icon }) => (
          <Link href={href} key={href} className={styles.card}>
            <span className={styles.icon}><Icon size={24} aria-hidden="true" /></span>
            <h2>{title}</h2><p>{description}</p>
            <span className={styles.action}>Abrir módulo <ArrowUpRight size={17} aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
