import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { requireUser, SESSION_COOKIE } from "@/features/auth/services/session";
import type { AnalysisType } from "@/features/tests/types/analysis";
import type { AnalysisPagination, AnalysesScreenData } from "../types/analysis";
import { analysisPageUrl, isAnalysesPage } from "../utils/analysis";

async function getCategories(headers: Record<string, string>) {
  const categories: AnalysisType[] = [];
  let totalPages = 1;
  for (let page = 0; page < totalPages; page++) {
    const result = await apiRequest<{ content: AnalysisType[]; page: number; totalPages: number }>(`analysis-types?page=${page}&size=100`, { headers });
    if (!Array.isArray(result.content) || result.page !== page || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0
      || !result.content.every(category => category && Number.isSafeInteger(category.id) && category.id > 0 && typeof category.name === "string")) {
      throw new Error("Respuesta de categorías inválida.");
    }
    categories.push(...result.content);
    totalPages = result.totalPages;
  }
  return categories.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function getLaboratoryAnalyses(pagination: AnalysisPagination): Promise<AnalysesScreenData> {
  const user = await requireUser("ADMIN");
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  const headers = { Authorization: `Bearer ${token}` };

  try {
    const [analyses, categories] = await Promise.all([
      apiRequest<unknown>(`laboratory-analyses?page=${pagination.page}&size=${pagination.size}`, { headers }),
      getCategories(headers),
    ]);
    if (!isAnalysesPage(analyses, pagination)) throw new Error("Respuesta de pruebas inválida.");
    if (analyses.page > 0 && analyses.page >= analyses.totalPages) {
      redirect(analysisPageUrl({ ...pagination, page: Math.max(0, analyses.totalPages - 1) }));
    }
    return { analyses, categories, canCreate: user.permissions.includes("CATALOG_CREATE") };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  }
}
