import CatalogHeading from "./heading";
import styles from "./page.module.css";

export default function PublicTestsLoading() {
  return (
    <>
      <CatalogHeading />
      <section className={styles.containerData} role="status" aria-label="Cargando información de laboratorio" aria-busy="true">
        <div className={styles.skeletonCatalog} aria-hidden="true">
          <div className={`${styles.skeleton} ${styles.skeletonSearch}`} />
          <div className={styles.skeletonCategories}>
            {Array.from({ length: 4 }, (_, index) => <div key={index} className={`${styles.skeleton} ${styles.skeletonCategory}`} />)}
          </div>
          <div className={`${styles.skeleton} ${styles.skeletonCount}`} />
          <div className={styles.skeletonGrid}>
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className={styles.skeletonCard}>
                <div className={`${styles.skeleton} ${styles.skeletonCategory}`} />
                <div className={`${styles.skeleton} ${styles.skeletonTitle}`} />
                <div className={`${styles.skeleton} ${styles.skeletonLine}`} />
                <div className={`${styles.skeleton} ${styles.skeletonLine}`} />
                <div className={`${styles.skeleton} ${styles.skeletonLink}`} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
