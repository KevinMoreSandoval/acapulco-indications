"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, FlaskConical, SearchX } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";
import AnalysisStatus from "@/features/laboratory/components/analysis-status";
import type { AnalysesPage } from "@/features/laboratory/types/analysis";
import type { AnalysisType } from "@/features/tests/types/analysis";
import styles from "./tests-screen.module.css";
import TestsFilters from "./filters";
import { EMPTY_TEST_FILTERS, hasTestFilters, testsPageUrl, type TestFilters } from "../../utils/test-filters";

const creationDateFormat = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  hour12: false, timeZone: "America/Lima",
});

export default function TestsScreen({ analyses, categories, creations, filters }: {
  analyses: AnalysesPage;
  categories: AnalysisType[];
  creations: Record<string, { email: string | null; occurredAt: string | null }>;
  filters: TestFilters;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const categoryNames = new Map(categories.map(category => [category.id, category.name]));
  const first = analyses.totalElements ? analyses.page * analyses.size + 1 : 0;
  const last = Math.min((analyses.page + 1) * analyses.size, analyses.totalElements);
  const filtered = hasTestFilters(filters);

  function applyFilters(values: TestFilters) {
    startTransition(() => router.replace(testsPageUrl(0, values), { scroll: false }));
  }

  function goToPage(page: number) {
    startTransition(() => router.replace(testsPageUrl(page, filters), { scroll: false }));
  }

  return <section className={styles.screen} aria-labelledby="tests-title" aria-busy={pending}>
    <header className={styles.heading}>
      <h1 id="tests-title">Auditoría de pruebas</h1>
      <p>Supervisa quién creó cada prueba, su fecha de registro y su estado actual.</p>
    </header>
    <TestsFilters key={JSON.stringify(filters)} filters={filters} categories={categories} pending={pending} onApply={applyFilters} />
    {pending && <p role="status" className={styles.muted}>Cargando pruebas…</p>}
    <div className={styles.panel}>
      {analyses.content.length ? <div className={styles.tableScroll} role="region" aria-label="Auditoría de pruebas" tabIndex={0}>
        <table className={styles.table}>
          <caption className={styles.srOnly}>Autoría, fecha de creación y estado actual de las pruebas, máximo 10 por página</caption>
          <thead><tr><th scope="col">Prueba</th><th scope="col">Categoría</th><th scope="col">Creada por</th><th scope="col">Fecha de creación</th><th scope="col">Estado actual</th></tr></thead>
          <tbody>{analyses.content.map(analysis => {
            const creation = creations[analysis.id];
            const createdAt = analysis.createdAt || creation?.occurredAt;
            const validDate = createdAt && Number.isFinite(Date.parse(createdAt));
            return <tr key={analysis.id}>
            <th scope="row">{analysis.name}</th>
            <td>{analysis.analysisTypeId === null ? "Sin categoría" : categoryNames.get(analysis.analysisTypeId) ?? "Categoría no disponible"}</td>
            <td className={styles.creator}>{creation?.email === "SYSTEM" ? "Sistema" : creation?.email || "Sin autor registrado"}</td>
            <td className={styles.date}>{validDate ? <time dateTime={createdAt}>{creationDateFormat.format(new Date(createdAt))}</time> : "Sin fecha registrada"}</td>
            <td><AnalysisStatus status={analysis.status} archivedAt={analysis.archivedAt} /></td>
          </tr>;
          })}</tbody>
        </table>
      </div> : <DSAEmptyState icon={filtered ? <SearchX size={28} /> : <FlaskConical size={28} />}
        title={filtered ? "No encontramos pruebas" : "No hay pruebas para auditar"}
        description={filtered ? "Cambia o limpia los filtros para consultar otros resultados." : "Cuando se registren pruebas, podrás consultar aquí su autoría, fecha de creación y estado actual."}
        action={filtered ? <button type="button" className={styles.secondary} disabled={pending} onClick={() => applyFilters(EMPTY_TEST_FILTERS)}>Limpiar filtros</button> : undefined} />}
      <footer className={styles.pagination}>
        <p>Mostrando {first}–{last} de {analyses.totalElements} {analyses.totalElements === 1 ? "prueba" : "pruebas"}</p>
        <nav aria-label="Paginación de pruebas" className={styles.controls}>
          <span>Página {analyses.page + 1} de {Math.max(1, analyses.totalPages)}</span>
          <button type="button" aria-label="Página anterior" disabled={pending || analyses.page === 0} onClick={() => goToPage(analyses.page - 1)}><ChevronLeft size={18} aria-hidden="true" />Anterior</button>
          <button type="button" aria-label="Página siguiente" disabled={pending || analyses.page >= analyses.totalPages - 1} onClick={() => goToPage(analyses.page + 1)}>Siguiente<ChevronRight size={18} aria-hidden="true" /></button>
        </nav>
      </footer>
    </div>
  </section>;
}
