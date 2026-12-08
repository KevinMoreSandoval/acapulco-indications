"use client";

import { useState } from "react";
import { FlaskConical, SearchX } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";
import type { AnalysisType, LaboratoryAnalysis } from "../../types/analysis";
import IndicationsFilter from "../indications-filters";
import CardTest from "../card-test";
import styles from "./catalog.module.css";

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

export default function AnalysisCatalog({ analyses, categories }: { analyses: LaboratoryAnalysis[]; categories: AnalysisType[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<number | null>(null);
  const query = normalize(search.trim());
  const results = analyses.filter(analysis => (category === null || analysis.analysisTypeId === category)
    && normalize(`${analysis.name} ${analysis.description ?? ""}`).includes(query));

  return (
    <section className={styles.catalog} aria-label="Pruebas de laboratorio">
      <IndicationsFilter categories={categories} search={search} category={category} onSearchChange={setSearch} onCategoryChange={setCategory} />
      <p className={styles.count} role="status">{results.length} {results.length === 1 ? "prueba disponible" : "pruebas disponibles"}</p>
      {results.length ? (
        <div className={styles.grid}>
          {results.map(analysis => <CardTest key={analysis.id} analysis={analysis} categoryName={categories.find(item => item.id === analysis.analysisTypeId)?.name} />)}
        </div>
      ) : <DSAEmptyState
        icon={analyses.length ? <SearchX size={28} /> : <FlaskConical size={28} />}
        title={analyses.length ? "No encontramos pruebas" : "No hay pruebas disponibles"}
        description={analyses.length ? "Prueba con otro nombre o cambia la especialidad seleccionada." : "Las pruebas aparecerán aquí cuando estén publicadas."}
        action={analyses.length ? <button type="button" onClick={() => { setSearch(""); setCategory(null); }}>Limpiar filtros</button> : undefined}
      />}
    </section>
  );
}
