"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, FlaskConical, SearchX } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";
import type { AnalysisPopularity, AnalysisType, LaboratoryAnalysis } from "../../types/analysis";
import IndicationsFilter from "../indications-filters";
import CardTest from "../card-test";
import styles from "./catalog.module.css";

const PAGE_SIZE = 10;

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

export default function AnalysisCatalog({ analyses, categories, popularity }: {
  analyses: LaboratoryAnalysis[];
  categories: AnalysisType[];
  popularity: AnalysisPopularity[];
}) {
  const [search, setSearch] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [page, setPage] = useState(0);
  const query = normalize(search.trim());
  const visitsByAnalysis = new Map(popularity.map(item => [item.analysisId, item.visits]));
  const results = analyses
    .filter(analysis => (!selectedCategoryIds.length || (analysis.analysisTypeId !== null && selectedCategoryIds.includes(analysis.analysisTypeId)))
      && normalize(`${analysis.name} ${analysis.description ?? ""}`).includes(query))
    .sort((left, right) => (visitsByAnalysis.get(right.id) ?? 0) - (visitsByAnalysis.get(left.id) ?? 0)
      || left.name.localeCompare(right.name, "es"));
  const pageCount = Math.ceil(results.length / PAGE_SIZE);
  const pageResults = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const firstResult = results.length ? page * PAGE_SIZE + 1 : 0;
  const lastResult = Math.min((page + 1) * PAGE_SIZE, results.length);
  const updateSearch = (value: string) => {
    setSearch(value);
    setPage(0);
  };
  const updateCategories = (value: number[]) => {
    setSelectedCategoryIds(value);
    setPage(0);
  };

  return (
    <section className={styles.catalog} aria-label="Pruebas de laboratorio">
      <IndicationsFilter categories={categories} search={search} selectedCategoryIds={selectedCategoryIds}
        onSearchChange={updateSearch} onCategoriesChange={updateCategories} />
      <h2 className={styles.title}>{query || selectedCategoryIds.length > 0 ? "Resultados de búsqueda" : "Pruebas más visitadas"}</h2>
      {results.length ? (
        <>
          <div className={styles.grid}>
            {pageResults.map(analysis => <CardTest key={analysis.id} analysis={analysis} />)}
          </div>
          <div className={styles.resultsFooter}>
            <p className={styles.count} role="status">
              Mostrando {firstResult}-{lastResult} de {results.length} {results.length === 1 ? "prueba" : "pruebas"}
            </p>
            <nav className={styles.pagination} aria-label="Paginación de pruebas">
              <button type="button" aria-label="Página anterior" onClick={() => setPage(current => current - 1)} disabled={page === 0}>
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <span>{page + 1} de {pageCount}</span>
              <button type="button" aria-label="Página siguiente" onClick={() => setPage(current => current + 1)} disabled={page === pageCount - 1}>
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </nav>
          </div>
        </>
      ) : <DSAEmptyState
        icon={analyses.length ? <SearchX size={28} /> : <FlaskConical size={28} />}
        title={analyses.length ? "No encontramos pruebas" : "No hay pruebas disponibles"}
        description={analyses.length ? "Prueba con otro nombre o cambia las categorías seleccionadas." : "Las pruebas aparecerán aquí cuando estén publicadas."}
        action={analyses.length ? <button type="button" onClick={() => { updateSearch(""); updateCategories([]); }}>Limpiar filtros</button> : undefined}
      />}
    </section>
  );
}
