"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, CircleCheck, FilePenLine, FlaskConical, Plus } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";
import type { AnalysesScreenData } from "../../types/analysis";
import { ANALYSIS_PAGE_SIZES, analysisPageUrl } from "../../utils/analysis";
import AnalysisForm from "../analysis-form";
import styles from "./analyses-screen.module.css";

const numberFormatter = new Intl.NumberFormat("es-PE");

export default function AnalysesScreen({ analyses, categories, canCreate }: AnalysesScreenData) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const categoryNames = new Map(categories.map(category => [category.id, category.name]));
  const first = analyses.totalElements ? analyses.page * analyses.size + 1 : 0;
  const last = Math.min((analyses.page + 1) * analyses.size, analyses.totalElements);

  function navigate(page: number, size = analyses.size) {
    startTransition(() => router.push(analysisPageUrl({ page, size }), { scroll: false }));
  }

  return (
    <section className={styles.screen} aria-labelledby="analyses-title" aria-busy={pending}>
      <header className={styles.heading}>
        <div><h1 id="analyses-title">Pruebas de laboratorio</h1><p>Consulta las pruebas registradas y crea nuevas pruebas para el catálogo.</p></div>
        <button type="button" className={styles.primary} disabled={!canCreate || pending} title={!canCreate ? "No tienes permiso para crear pruebas" : undefined} onClick={() => setCreating(true)}>
          <Plus size={19} aria-hidden="true" />Crear prueba
        </button>
      </header>
      {pending && <p className={styles.help} role="status">Cargando pruebas…</p>}
      <div className={styles.panel}>
        <div className={styles.tableScroll} role="region" aria-label="Listado de pruebas de laboratorio" tabIndex={0}>
          <table className={styles.table}>
            <caption className={styles.srOnly}>Pruebas de laboratorio: nombre, descripción, categoría y estado de publicación</caption>
            <thead><tr><th scope="col">ID</th><th scope="col">Nombre de la prueba</th><th scope="col">Descripción</th><th scope="col">Categoría</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              {analyses.content.map(analysis => (
                <tr key={analysis.id}>
                  <td className={styles.identifier}>#{analysis.id}</td>
                  <th scope="row" className={styles.name}>{analysis.name}</th>
                  <td className={styles.description}>{analysis.description || <span className={styles.muted}>Sin descripción</span>}</td>
                  <td>{analysis.analysisTypeId === null ? "Sin categoría" : categoryNames.get(analysis.analysisTypeId) ?? "Categoría no disponible"}</td>
                  <td><span className={`${styles.status} ${analysis.status === "PUBLISHED" ? styles.published : styles.draft}`}>
                    {analysis.status === "PUBLISHED" ? <CircleCheck size={15} aria-hidden="true" /> : <FilePenLine size={15} aria-hidden="true" />}
                    {analysis.status === "PUBLISHED" ? "Publicada" : "Borrador"}
                  </span></td>
                </tr>
              ))}
              {!analyses.content.length && <tr><td colSpan={5}>
                <DSAEmptyState icon={<FlaskConical size={28} />} title="Todavía no hay pruebas registradas"
                  description="Crea la primera prueba para empezar a organizar el catálogo del laboratorio."
                  action={canCreate ? <button type="button" onClick={() => setCreating(true)}>Crear primera prueba</button> : undefined} />
              </td></tr>}
            </tbody>
          </table>
        </div>
        <footer className={styles.pagination}>
          <label className={styles.pageSize}>Filas por página
            <select value={analyses.size} disabled={pending} onChange={event => navigate(0, Number(event.target.value))}>
              {ANALYSIS_PAGE_SIZES.map(size => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          <p role="status">Mostrando {numberFormatter.format(first)}–{numberFormatter.format(last)} de {numberFormatter.format(analyses.totalElements)} pruebas</p>
          <nav className={styles.pageButtons} aria-label="Paginación de pruebas">
            <span>Página {analyses.page + 1} de {Math.max(1, analyses.totalPages)}</span>
            <button type="button" aria-label="Primera página" disabled={pending || analyses.page === 0} onClick={() => navigate(0)}><ChevronFirst size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Página anterior" disabled={pending || analyses.page === 0} onClick={() => navigate(analyses.page - 1)}><ChevronLeft size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Página siguiente" disabled={pending || analyses.page >= analyses.totalPages - 1} onClick={() => navigate(analyses.page + 1)}><ChevronRight size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Última página" disabled={pending || analyses.page >= analyses.totalPages - 1} onClick={() => navigate(analyses.totalPages - 1)}><ChevronLast size={18} aria-hidden="true" /></button>
          </nav>
        </footer>
      </div>
      {creating && <AnalysisForm categories={categories} onClose={() => setCreating(false)} onSaved={() => router.refresh()} />}
    </section>
  );
}
