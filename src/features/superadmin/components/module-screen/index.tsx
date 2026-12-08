import type { ReactNode } from "react";
import { DSAEmptyState } from "@/shared/components";
import styles from "./module-screen.module.css";

type ModuleScreenProps = { title: string; description: string; icon: ReactNode };

export default function SuperadminModuleScreen({ title, description, icon }: ModuleScreenProps) {
  return (
    <section className={styles.screen} aria-label={title}>
      <header className={styles.heading}><h1>{title}</h1><p>{description}</p></header>
      <div className={styles.panel}>
        <DSAEmptyState headingAs="h2" icon={icon} title="Módulo en preparación" description="Las opciones de este módulo estarán disponibles aquí." />
      </div>
    </section>
  );
}
