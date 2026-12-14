import "server-only";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { isUuid } from "@/shared/utils/uuid";
import { requireUser, SESSION_COOKIE } from "@/features/auth/services/session";
import type { LaboratoryAnalysis } from "@/features/tests/types/analysis";
import { analysisSections, type AnalysisDetailItem, type AnalysisSectionKey } from "../config/analysis-sections";

export async function getManagedAnalysis(id: string) {
  const user = await requireUser("ADMIN");
  if (!isUuid(id)) notFound();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  const headers = { Authorization: `Bearer ${token}` };
  try {
    const analysis = await apiRequest<LaboratoryAnalysis>(`laboratory-analyses/${id}`, { headers });
    if (analysis.archivedAt) notFound();
    if (analysis.id.toLowerCase() !== id.toLowerCase() || typeof analysis.name !== "string" || !["DRAFT", "PUBLISHED"].includes(analysis.status)) {
      throw new Error("Respuesta de prueba inválida.");
    }
    const sections = {} as Record<AnalysisSectionKey, AnalysisDetailItem[]>;
    await Promise.all(analysisSections.map(async section => {
      const items: AnalysisDetailItem[] = [];
      for (let page = 0, totalPages = 1; page < totalPages; page++) {
        const result = await apiRequest<{ content: Record<string, unknown>[]; page: number; totalPages: number }>(
          `laboratory-analyses/${id}/${section.key}?page=${page}&size=100`, { headers });
        if (!Array.isArray(result.content) || result.page !== page || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0) {
          throw new Error("Respuesta de contenido inválida.");
        }
        for (const row of result.content) {
          if (!row || !Number.isSafeInteger(row.id) || Number(row.id) <= 0 || typeof row.laboratoryAnalysisId !== "string" || row.laboratoryAnalysisId.toLowerCase() !== id.toLowerCase()
            || typeof row[section.field] !== "string" || !Number.isSafeInteger(row.displayOrder) || Number(row.displayOrder) < 0) {
            throw new Error("Contenido de prueba inválido.");
          }
          items.push({ id: row.id as number, text: row[section.field] as string, displayOrder: row.displayOrder as number });
        }
        totalPages = result.totalPages;
      }
      sections[section.key] = items.sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
    }));
    return { analysis, sections, permissions: {
      create: !analysis.archivedAt && user.permissions.includes("CATALOG_CREATE"), update: !analysis.archivedAt && user.permissions.includes("CATALOG_UPDATE"),
      delete: !analysis.archivedAt && user.permissions.includes("CATALOG_DELETE"), publish: !analysis.archivedAt && user.permissions.includes("CATALOG_PUBLISH"),
    } };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
