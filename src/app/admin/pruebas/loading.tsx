import styles from "@/features/laboratory/components/analyses-screen/analyses-screen.module.css";

export default function LaboratoryTestsLoading() {
  return (
    <section className={styles.screen} aria-busy="true">
      <header className={styles.heading}><div><h1>Pruebas de laboratorio</h1><p>Consulta y gestiona el catálogo del laboratorio.</p></div></header>
      <div className={`${styles.panel} ${styles.loading}`} role="status">Cargando pruebas…</div>
    </section>
  );
}
