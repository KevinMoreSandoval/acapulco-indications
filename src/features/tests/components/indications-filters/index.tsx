"use client";

import { FlaskConical } from "lucide-react";
import { DSABadgeCategorie, DSASearchInput } from "@/shared/components";
import type { AnalysisType } from "../../types/analysis";
import styles from "./indications-filters.module.css";

type IndicationsFilterProps = {
  categories: AnalysisType[];
  search: string;
  category: number | null;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: number | null) => void;
};

export default function IndicationsFilter({ categories, search, category, onSearchChange, onCategoryChange }: IndicationsFilterProps) {
  return (
    <div className={styles.container}>
      <DSASearchInput value={search} onChange={onSearchChange} placeholder="Busca tu análisis..." />
      <div className={styles.categories} role="group" aria-label="Filtrar por especialidad">
        <DSABadgeCategorie icon={FlaskConical} label="Todas" active={category === null} onClick={() => onCategoryChange(null)} />
        {categories.map(item => (
          <DSABadgeCategorie key={item.id} icon={FlaskConical} label={item.name} active={category === item.id}
            onClick={() => onCategoryChange(category === item.id ? null : item.id)} />
        ))}
      </div>
    </div>
  );
}
