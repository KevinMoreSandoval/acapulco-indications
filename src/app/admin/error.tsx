"use client";

import { AlertCircle } from "lucide-react";
import styles from "@/features/laboratory/components/home-screen/home-screen.module.css";

export default function LaboratoryError({ reset }: { reset: () => void }) {
  return (
    <section className={styles.error} role="alert">
      <AlertCircle size={28} aria-hidden="true" />
      <h1>No se pudo cargar el laboratorio</h1>
      <p>No pudimos obtener los datos. Intenta nuevamente.</p>
      <button type="button" onClick={reset}>Reintentar</button>
    </section>
  );
}
