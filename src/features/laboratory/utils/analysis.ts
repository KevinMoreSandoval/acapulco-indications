import type { AnalysisFilters, AnalysisFormErrors, AnalysisFormValues, AnalysisPagination, AnalysesPage } from "../types/analysis";
import { isUuid } from "../../../shared/utils/uuid.ts";

export const DEFAULT_ANALYSIS_PAGE_SIZE = 10;

export function parseAnalysisPagination(params: Record<string, string | string[] | undefined>): AnalysisPagination {
  const page = typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 0;
  return { page: Number.isSafeInteger(page) && page >= 0 && page <= 2147483647 ? page : 0,
    size: DEFAULT_ANALYSIS_PAGE_SIZE };
}

export function analysisPageUrl({ page }: Pick<AnalysisPagination, "page">, filters?: AnalysisFilters) {
  const query = new URLSearchParams();
  if (page) query.set("page", String(page));
  if (filters?.query) query.set("q", filters.query);
  if (filters?.category) query.set("category", filters.category);
  if (filters?.status) query.set("status", filters.status);
  if (filters?.from) query.set("from", filters.from);
  if (filters?.to) query.set("to", filters.to);
  return `/admin/pruebas${query.size ? `?${query}` : ""}`;
}

export function parseAnalysisFilters(params: Record<string, string | string[] | undefined>): AnalysisFilters {
  const validDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  return { query: typeof params.q === "string" ? params.q.trim().slice(0, 255) : "",
    category: typeof params.category === "string" && /^[1-9]\d*$/.test(params.category) && Number.isSafeInteger(Number(params.category)) ? params.category : "",
    status: typeof params.status === "string" && ["DRAFT", "PUBLISHED"].includes(params.status) ? params.status : "",
    ...(validDate(params.from) ? { from: params.from } : {}), ...(validDate(params.to) ? { to: params.to } : {}) };
}

export function validateAnalysis(values: AnalysisFormValues): AnalysisFormErrors {
  const errors: AnalysisFormErrors = {};
  if (!Array.isArray(values.sampleTypeIds) || values.sampleTypeIds.length > 50
    || values.sampleTypeIds.some(id => !Number.isSafeInteger(id) || id <= 0)
    || new Set(values.sampleTypeIds).size !== values.sampleTypeIds.length) {
    errors.sampleTypeIds = "Selecciona hasta 50 tipos de muestra válidos, sin repetir.";
  }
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
    && result.content.every(row => row && isUuid(row.id) && typeof row.name === "string"
      && (row.description === null || typeof row.description === "string")
      && (row.archivedAt == null || (typeof row.archivedAt === "string" && Number.isFinite(Date.parse(row.archivedAt))))
      && (row.analysisTypeId === null || (Number.isSafeInteger(row.analysisTypeId) && row.analysisTypeId > 0))
      && (row.sampleTypeIds === undefined || (Array.isArray(row.sampleTypeIds) && row.sampleTypeIds.every(id => Number.isSafeInteger(id) && id > 0)))
      && ["DRAFT", "PUBLISHED"].includes(row.status));
}
