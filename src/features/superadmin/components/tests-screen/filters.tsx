"use client";

import { useState, type FormEvent } from "react";
import { Search, RotateCcw } from "lucide-react";
import { DSADatePicker, DSASelectField } from "@/shared/components";
import type { AnalysisType } from "@/features/tests/types/analysis";
import { EMPTY_TEST_FILTERS, type TestFilters } from "../../utils/test-filters";
import styles from "./tests-screen.module.css";

export default function TestsFilters({ filters, categories, pending, onApply }: {
  filters: TestFilters; categories: AnalysisType[]; pending: boolean; onApply: (filters: TestFilters) => void;
}) {
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState("");
  function change(field: keyof TestFilters, value: string) {
    setDraft(previous => ({ ...previous, [field]: value }));
    setError("");
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) {
      setError("La fecha desde debe ser anterior o igual a la fecha hasta.");
      return;
    }
    onApply({ ...draft, query: draft.query.trim(), creator: draft.creator.trim() });
  }
  return <form className={styles.filters} aria-label="Filtros de auditoría de pruebas" onSubmit={submit}>
    <fieldset className={styles.filterFields} disabled={pending}>
      <legend className={styles.srOnly}>Criterios de búsqueda</legend>
      <label className={styles.field} htmlFor="audit-test-name">Prueba
        <input id="audit-test-name" type="search" maxLength={255} placeholder="Nombre de la prueba" value={draft.query} onChange={event => change("query", event.target.value)} />
      </label>
      <label className={styles.field} htmlFor="audit-test-creator">Creada por
        <input id="audit-test-creator" type="search" maxLength={150} placeholder="Correo del creador" value={draft.creator} onChange={event => change("creator", event.target.value)} />
      </label>
      <DSASelectField id="audit-test-category" label="Categoría" size="compact" placeholder="Todas las categorías" value={draft.category}
        disabled={pending} onValueChange={value => change("category", value)} options={categories.map(category => ({ value: String(category.id), label: category.name }))} />
      <DSASelectField id="audit-test-status" label="Estado actual" size="compact" placeholder="Todos los estados" value={draft.status}
        disabled={pending} onValueChange={value => change("status", value)} options={[{ value: "DRAFT", label: "Borrador" }, { value: "PUBLISHED", label: "Publicada" }]} />
      <DSADatePicker id="audit-test-from" label="Creada desde" value={draft.from ?? ""} max={draft.to} disabled={pending} onValueChange={value => change("from", value)} />
      <DSADatePicker id="audit-test-to" label="Creada hasta" value={draft.to ?? ""} min={draft.from} disabled={pending} onValueChange={value => change("to", value)} />
    </fieldset>
    {error && <p className={styles.filterError} role="alert">{error}</p>}
    <div className={styles.filterActions}>
      <button type="button" className={styles.secondary} disabled={pending} onClick={() => { setDraft(EMPTY_TEST_FILTERS); setError(""); onApply(EMPTY_TEST_FILTERS); }}><RotateCcw size={16} aria-hidden="true" />Limpiar filtros</button>
      <button type="submit" className={styles.primary} disabled={pending}><Search size={16} aria-hidden="true" />Aplicar filtros</button>
    </div>
  </form>;
}
