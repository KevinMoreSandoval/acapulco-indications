"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Check, RotateCcw, SlidersHorizontal, Tags, X } from "lucide-react";
import { DSAEmptyState, DSASearchInput } from "@/shared/components";
import CategoryLabel from "@/features/laboratory/components/category-label";
import { categoryAppearance } from "@/features/laboratory/config/category-appearance";
import drawer from "@/features/laboratory/components/analysis-filters/analysis-filters.module.css";
import type { AnalysisType } from "../../types/analysis";
import styles from "./indications-filters.module.css";

type IndicationsFilterProps = {
  categories: AnalysisType[];
  search: string;
  selectedCategoryIds: number[];
  onSearchChange: (value: string) => void;
  onCategoriesChange: (value: number[]) => void;
};

export default function IndicationsFilter({ categories, search, selectedCategoryIds, onSearchChange, onCategoriesChange }: IndicationsFilterProps) {
  const [open, setOpen] = useState(false);
  const selectedCategories = categories.filter(category => selectedCategoryIds.includes(category.id));
  return (
    <div className={styles.filters}>
      <div className={styles.container}>
        <DSASearchInput value={search} onChange={onSearchChange} placeholder="Buscar prueba..." ariaLabel="Buscar prueba" className={styles.searchInput} />
        <button type="button" className={styles.filterButton} aria-label={selectedCategories.length ? `Abrir filtros, ${selectedCategories.length} ${selectedCategories.length === 1 ? "categoría aplicada" : "categorías aplicadas"}` : "Abrir filtros"}
          aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <SlidersHorizontal size={22} aria-hidden="true" />
          {selectedCategories.length > 0 && <span className={styles.indicator} aria-hidden="true" />}
        </button>
      </div>
      {selectedCategories.length > 0 && <ul className={styles.badges} aria-label="Categorías aplicadas">
        {selectedCategories.map(category => {
          const { icon: Icon, color, background } = categoryAppearance(category.code);
          return <li key={category.id} className={styles.badge} style={{ "--category-color": color, "--category-background": background } as CSSProperties}>
            <Icon size={16} aria-hidden="true" /><span>{category.name}</span>
            <button type="button" aria-label={`Quitar categoría ${category.name}`} onClick={() => onCategoriesChange(selectedCategoryIds.filter(id => id !== category.id))}>
              <X size={15} aria-hidden="true" />
            </button>
          </li>;
        })}
      </ul>}
      {open && <PublicFilters categories={categories} selectedCategoryIds={selectedCategoryIds} onClose={() => setOpen(false)}
        onApply={selected => { onCategoriesChange(selected); setOpen(false); }} />}
    </div>
  );
}

function PublicFilters({ categories, selectedCategoryIds, onClose, onApply }: {
  categories: AnalysisType[]; selectedCategoryIds: number[]; onClose: () => void;
  onApply: (selected: number[]) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(selectedCategoryIds);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = previous; };
  }, []);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected.length) return;
    onApply(selected);
  }
  return <dialog ref={ref} className={drawer.drawer} aria-labelledby="public-filters-title" aria-describedby="public-filters-description" onCancel={event => event.preventDefault()}>
    <header className={drawer.header}>
      <div><h2 id="public-filters-title">Filtros</h2><p id="public-filters-description">Selecciona una o varias categorías para filtrar las pruebas.</p></div>
      <button type="button" className={drawer.close} aria-label="Cerrar filtros" onClick={onClose}><X size={20} /></button>
    </header>
    <form className={drawer.form} onSubmit={submit}>
      <div className={drawer.fields}>
        {categories.length ? <fieldset className={styles.categoryOptions}>
          <legend>Categorías</legend>
          {categories.map(category => <label key={category.id} className={styles.categoryOption}>
            <input type="checkbox" name="categoryIds" value={String(category.id)} checked={selected.includes(category.id)}
              onChange={event => setSelected(current => event.target.checked ? [...current, category.id] : current.filter(id => id !== category.id))} />
            <CategoryLabel category={category} />
          </label>)}
        </fieldset> : <DSAEmptyState compact icon={<Tags size={24} />} title="No hay categorías disponibles" description="Las categorías aparecerán aquí cuando estén registradas." />}
      </div>
      <footer className={`${drawer.footer} ${styles.footer}`}>
        <button type="button" className={drawer.clear} disabled={!selected.length && !selectedCategoryIds.length} onClick={() => onApply([])}><RotateCcw size={17} />Limpiar filtros</button>
        <button type="submit" className={drawer.apply} disabled={!selected.length}><Check size={18} />Aplicar filtros</button>
      </footer>
    </form>
  </dialog>;
}
