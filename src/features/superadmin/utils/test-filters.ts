import { parseAnalysisFilters } from "../../laboratory/utils/analysis.ts";
import type { AnalysisFilters } from "../../laboratory/types/analysis";
import type { LaboratoryAnalysis } from "../../tests/types/analysis";

export type TestFilters = AnalysisFilters & { creator: string };
export type TestCreation = { email: string | null; occurredAt: string | null };
export const EMPTY_TEST_FILTERS: TestFilters = { query: "", creator: "", category: "", status: "" };

export function parseTestFilters(params: Record<string, string | string[] | undefined>): TestFilters {
  const filters = parseAnalysisFilters(params);
  if (filters.from && filters.to && filters.from > filters.to) [filters.from, filters.to] = [filters.to, filters.from];
  return { ...filters, creator: typeof params.creator === "string" ? params.creator.trim().slice(0, 150) : "" };
}

export function testsPageUrl(page: number, filters: TestFilters) {
  const params = new URLSearchParams();
  if (page) params.set("page", String(page));
  if (filters.query) params.set("q", filters.query);
  for (const field of ["creator", "category", "status", "from", "to"] as const) {
    if (filters[field]) params.set(field, filters[field]);
  }
  return `/superadmin/pruebas${params.size ? `?${params}` : ""}`;
}

export function hasTestFilters(filters: TestFilters) {
  return Boolean(filters.query || filters.creator || filters.category || filters.status || filters.from || filters.to);
}

const normalize = (value: string) => value.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function matchesTestFilters(analysis: LaboratoryAnalysis, creation: TestCreation | undefined, filters: TestFilters) {
  const createdAt = analysis.createdAt || creation?.occurredAt;
  const timestamp = createdAt ? Date.parse(createdAt) : NaN;
  return normalize(analysis.name).includes(normalize(filters.query))
    && (!filters.creator || normalize(creation?.email === "SYSTEM" ? "Sistema SYSTEM" : creation?.email ?? "").includes(normalize(filters.creator)))
    && (!filters.category || analysis.analysisTypeId === Number(filters.category))
    && (!filters.status || analysis.status === filters.status)
    && (!filters.from || timestamp >= Date.parse(`${filters.from}T00:00:00-05:00`))
    && (!filters.to || timestamp < Date.parse(`${filters.to}T00:00:00-05:00`) + 86400000);
}
