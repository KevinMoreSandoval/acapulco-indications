import type { AnalysisFormErrors, AnalysisFormValues, AnalysisPagination, AnalysesPage } from "../types/analysis";

export const ANALYSIS_PAGE_SIZES = [10, 20, 50];
export const DEFAULT_ANALYSIS_PAGE_SIZE = 10;

export function parseAnalysisPagination(params: Record<string, string | string[] | undefined>): AnalysisPagination {
  const page = typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 0;
  const size = typeof params.size === "string" ? Number(params.size) : DEFAULT_ANALYSIS_PAGE_SIZE;
  return { page: Number.isSafeInteger(page) && page >= 0 && page <= 2147483647 ? page : 0,
    size: ANALYSIS_PAGE_SIZES.includes(size) ? size : DEFAULT_ANALYSIS_PAGE_SIZE };
}

export function analysisPageUrl({ page, size }: AnalysisPagination) {
  const query = new URLSearchParams();
  if (page) query.set("page", String(page));
  if (size !== DEFAULT_ANALYSIS_PAGE_SIZE) query.set("size", String(size));
  return `/admin/pruebas${query.size ? `?${query}` : ""}`;
}

export function validateAnalysis(values: AnalysisFormValues): AnalysisFormErrors {
  const errors: AnalysisFormErrors = {};
  if (!values.name.trim()) errors.name = "Ingresa el nombre de la prueba.";
  else if (values.name.trim().length > 255) errors.name = "El nombre admite hasta 255 caracteres.";
  if (values.description.trim().length > 255) errors.description = "La descripción admite hasta 255 caracteres.";
  if (!/^[1-9]\d*$/.test(values.analysisTypeId) || !Number.isSafeInteger(Number(values.analysisTypeId))) {
    errors.analysisTypeId = "Selecciona una categoría válida.";
  }
  return errors;
}

export function isAnalysesPage(value: unknown, pagination: AnalysisPagination): value is AnalysesPage {
  if (!value || typeof value !== "object") return false;
  const result = value as AnalysesPage;
  return Array.isArray(result.content) && result.page === pagination.page && result.size === pagination.size
    && Number.isSafeInteger(result.totalElements) && result.totalElements >= 0
    && result.totalPages === Math.ceil(result.totalElements / result.size)
    && result.content.length === Math.max(0, Math.min(result.size, result.totalElements - result.page * result.size))
    && new Set(result.content.map(row => row?.id)).size === result.content.length
    && result.content.every(row => row && Number.isSafeInteger(row.id) && row.id > 0 && typeof row.name === "string"
      && (row.description === null || typeof row.description === "string")
      && (row.analysisTypeId === null || (Number.isSafeInteger(row.analysisTypeId) && row.analysisTypeId > 0))
      && ["DRAFT", "PUBLISHED"].includes(row.status));
}
