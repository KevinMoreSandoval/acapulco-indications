"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { DSADatePicker, DSASelectField } from "@/shared/components";
import type { AnalysisType } from "@/features/tests/types/analysis";
import type { AnalysisFilters } from "../../types/analysis";
import AnalysisStatus from "../analysis-status";
import CategoryLabel from "../category-label";
import styles from "./analysis-filters.module.css";

export default function AnalysisFiltersPanel({ filters, categories, onApply, onClose }: {
  filters: AnalysisFilters; categories: AnalysisType[]; onApply: (filters: AnalysisFilters) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = previous; };
  }, []);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) { setError("La fecha desde debe ser anterior o igual a la fecha hasta."); return; }
    onApply({ ...draft, query: draft.query.trim() });
  }
  function change(field: keyof AnalysisFilters, value: string) { setDraft(previous => ({ ...previous, [field]: value })); setError(""); }
  return <dialog ref={ref} className={styles.drawer} aria-labelledby="analysis-filters-title" aria-describedby="analysis-filters-description" onCancel={event => event.preventDefault()}>
    <header className={styles.header}><div><h2 id="analysis-filters-title">Filtros</h2><p id="analysis-filters-description">Selecciona los criterios para filtrar las pruebas.</p></div>
      <button className={styles.close} type="button" aria-label="Cerrar filtros" onClick={onClose}><X size={20} /></button>
    </header>
    <form className={styles.form} onSubmit={submit}>
      <div className={styles.fields}>
        <label className={styles.field} htmlFor="filter-name">Nombre o descripción<input id="filter-name" type="search" maxLength={255} value={draft.query} onChange={event => change("query", event.target.value)} placeholder="Ej. Hemograma completo" /></label>
        <DSASelectField id="filter-category" label="Categoría" size="compact" placeholder="Todas las categorías" value={draft.category}
          onValueChange={value => change("category", value)} options={categories.map(category => ({ value: String(category.id), label: category.name, content: <CategoryLabel category={category} /> }))} />
        <DSASelectField id="filter-status" label="Estado" size="compact" placeholder="Todos" value={draft.status}
          onValueChange={value => change("status", value)} options={[
            { value: "DRAFT", label: "Borrador", content: <AnalysisStatus status="DRAFT" appearance="plain" /> },
            { value: "PUBLISHED", label: "Publicada", content: <AnalysisStatus status="PUBLISHED" appearance="plain" /> },
          ]} />
        <fieldset className={styles.dates}><legend>Fecha de creación</legend><div>
          <DSADatePicker id="filter-from" label="Desde" max={draft.to} value={draft.from ?? ""} onValueChange={value => change("from", value)} />
          <DSADatePicker id="filter-to" label="Hasta" min={draft.from} value={draft.to ?? ""} onValueChange={value => change("to", value)} />
        </div></fieldset>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <footer className={styles.footer}>
        <button type="button" className={styles.clear} onClick={() => onApply({ query: "", category: "", status: "" })}><RotateCcw size={17} />Limpiar filtros</button>
        <button type="submit" className={styles.apply}><Check size={18} />Aplicar filtros</button>
      </footer>
    </form>
  </dialog>;
}
