import type { ReactNode } from "react";
import { DSAEmptyState } from "@/shared/components";
import styles from "../home-screen/home-screen.module.css";

export default function LaboratoryModuleScreen({ title, description, icon }: { title: string; description: string; icon: ReactNode }) {
  return (
    <section className={styles.home} aria-label={title}>
      <header className={styles.heading}><h1>{title}</h1><p>{description}</p></header>
      <div className={styles.panel}>
        <DSAEmptyState headingAs="h2" icon={icon} title="Módulo en preparación" description="Las herramientas de este módulo estarán disponibles aquí." />
      </div>
    </section>
  );
}
