import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { requireUser, SESSION_COOKIE } from "@/features/auth/services/session";
import type { AnalysisType, LaboratoryAnalysis, SampleType } from "@/features/tests/types/analysis";
import type { AnalysisFilters, AnalysisPagination, AnalysesPage, AnalysesScreenData } from "../types/analysis";
import { analysisPageUrl, isAnalysesPage } from "../utils/analysis";

export async function getCategories(headers: Record<string, string>) {
  const categories: AnalysisType[] = [];
  let totalPages = 1;
  for (let page = 0; page < totalPages; page++) {
    const result = await apiRequest<{ content: AnalysisType[]; page: number; totalPages: number }>(`analysis-types?page=${page}&size=100`, { headers });
    if (!Array.isArray(result.content) || result.page !== page || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0
      || !result.content.every(category => category && Number.isSafeInteger(category.id) && category.id > 0 && typeof category.name === "string"
        && (category.code == null || typeof category.code === "string"))) {
      throw new Error("Respuesta de categorías inválida.");
    }
    categories.push(...result.content);
    totalPages = result.totalPages;
  }
  return categories.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

async function getSampleTypes(headers: Record<string, string>): Promise<SampleType[]> {
  const samples: SampleType[] = [];
  for (let page = 0, totalPages = 1; page < totalPages; page++) {
    const result = await apiRequest<{ content: SampleType[]; page: number; totalPages: number }>(`sample-types?page=${page}&size=100`, { headers });
    if (!Array.isArray(result.content) || result.page !== page || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0
      || !result.content.every(sample => sample && Number.isSafeInteger(sample.id) && sample.id > 0 && typeof sample.name === "string")) {
      throw new Error("Respuesta de tipos de muestra inválida.");
    }
    samples.push(...result.content);
    totalPages = result.totalPages;
  }
  return samples.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

async function getFilteredAnalyses(pagination: AnalysisPagination, filters: AnalysisFilters, headers: Record<string, string>): Promise<AnalysesPage> {
  // The backend has no search or category/status filters. Read all pages before filtering.
  const rows: LaboratoryAnalysis[] = [];
  for (let page = 0, totalPages = 1; page < totalPages; page++) {
    const result = await apiRequest<unknown>(`laboratory-analyses?page=${page}&size=100`, { headers });
    if (!isAnalysesPage(result, { page, size: 100 })) throw new Error("Respuesta de pruebas inválida.");
    rows.push(...result.content);
    totalPages = result.totalPages;
  }
  const query = filters.query.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const from = filters.from ? Date.parse(`${filters.from}T00:00:00-05:00`) : -Infinity;
  const until = filters.to ? Date.parse(`${filters.to}T00:00:00-05:00`) + 86400000 : Infinity;
  const matches = rows.filter(row => (!filters.status || row.status === filters.status)
    && (!filters.category || row.analysisTypeId === Number(filters.category))
    && ((!filters.from && !filters.to) || (Boolean(row.createdAt) && Date.parse(row.createdAt!) >= from && Date.parse(row.createdAt!) < until))
    && `${row.name} ${row.description ?? ""}`.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(query));
  return { content: matches.slice(pagination.page * pagination.size, (pagination.page + 1) * pagination.size),
    ...pagination, totalElements: matches.length, totalPages: Math.ceil(matches.length / pagination.size) };
}

export async function getLaboratoryAnalyses(pagination: AnalysisPagination, filters: AnalysisFilters = { query: "", category: "", status: "" }): Promise<AnalysesScreenData> {
  const user = await requireUser("ADMIN");
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  const headers = { Authorization: `Bearer ${token}` };

  try {
    const [analyses, categories, sampleTypes] = await Promise.all([
      filters.query || filters.category || filters.status || filters.from || filters.to ? getFilteredAnalyses(pagination, filters, headers)
        : apiRequest<unknown>(`laboratory-analyses?page=${pagination.page}&size=${pagination.size}`, { headers }),
      getCategories(headers),
      getSampleTypes(headers),
    ]);
    if (!isAnalysesPage(analyses, pagination)) throw new Error("Respuesta de pruebas inválida.");
    if (analyses.page > 0 && analyses.page >= analyses.totalPages) {
      redirect(analysisPageUrl({ ...pagination, page: Math.max(0, analyses.totalPages - 1) }, filters));
    }
    return { analyses, categories, sampleTypes, canCreate: user.permissions.includes("CATALOG_CREATE"), canUpdate: user.permissions.includes("CATALOG_UPDATE"),
      canDelete: user.permissions.includes("CATALOG_DELETE"), filters };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  }
}
