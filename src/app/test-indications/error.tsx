"use client";

import { useTransition } from "react";
import { CloudOff, RotateCw } from "lucide-react";
import CatalogHeading from "./heading";
import PublicTestsLoading from "./loading";
import styles from "./page.module.css";

export default function PublicTestsError({ retry }: { retry: () => void }) {
  const [pending, startTransition] = useTransition();

  if (pending) return <PublicTestsLoading />;

  return (
    <>
      <CatalogHeading />
      <section className={`${styles.containerData} ${styles.errorPanel}`} role="alert">
        <span className={styles.errorIcon} aria-hidden="true"><CloudOff size={28} /></span>
        <h2>No se pudo cargar la información de laboratorio</h2>
        <p>No pudimos conectar con el servicio. Intenta nuevamente en unos momentos.</p>
        <button type="button" onClick={() => startTransition(() => retry())}>
          <RotateCw size={16} aria-hidden="true" /> Reintentar
        </button>
      </section>
    </>
  );
}
