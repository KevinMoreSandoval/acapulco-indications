import type { LaboratoryDashboardMetrics } from "../types/dashboard";
import { isUuid } from "../../../shared/utils/uuid.ts";

type CatalogPage = {
  content: { id: string; status: "DRAFT" | "PUBLISHED" }[];
  page: number;
  totalPages: number;
  totalElements: number;
};

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

// Read all pages: the catalog API does not offer counts filtered by publication status.
export async function readLaboratoryMetrics(loadPage: (page: number) => Promise<unknown>): Promise<LaboratoryDashboardMetrics> {
  const ids = new Set<string>();
  const metrics = { totalTests: 0, publishedTests: 0, draftTests: 0 };
  let totalPages = 1;
  let totalElements: number | undefined;

  for (let page = 0; page < totalPages; page++) {
    const result = await loadPage(page) as CatalogPage | null;
    if (!result || !Array.isArray(result.content) || result.page !== page
      || !isCount(result.totalPages) || !isCount(result.totalElements)
      || result.totalPages !== Math.ceil(result.totalElements / 100)
      || (totalElements !== undefined && (result.totalElements !== totalElements || result.totalPages !== totalPages))
      || result.content.length !== Math.min(100, result.totalElements - page * 100)) {
      throw new Error("Respuesta de indicadores de laboratorio inválida.");
    }
    totalPages = result.totalPages;
    totalElements = result.totalElements;
    for (const analysis of result.content) {
      if (!analysis || !isUuid(analysis.id) || ids.has(analysis.id)
        || !["DRAFT", "PUBLISHED"].includes(analysis.status)) {
        throw new Error("Respuesta de indicadores de laboratorio inválida.");
      }
      ids.add(analysis.id);
      metrics.totalTests++;
      if (analysis.status === "PUBLISHED") metrics.publishedTests++;
      else metrics.draftTests++;
    }
  }
  if (metrics.totalTests !== totalElements) throw new Error("El catálogo cambió durante la consulta. Intenta nuevamente.");
  return metrics;
}
