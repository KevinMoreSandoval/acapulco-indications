import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { requireUser, SESSION_COOKIE } from "@/features/auth/services/session";
import { getCategories } from "@/features/laboratory/services/analyses";
import { DEFAULT_ANALYSIS_PAGE_SIZE, isAnalysesPage } from "@/features/laboratory/utils/analysis";
import type { LaboratoryAnalysis } from "@/features/tests/types/analysis";
import { EMPTY_TEST_FILTERS, hasTestFilters, matchesTestFilters, testsPageUrl, type TestCreation, type TestFilters } from "../utils/test-filters";

type CreationAudit = {
  resource: string;
  resourceId: string;
  action: string;
  actorEmail: string;
  occurredAt: string;
};

async function getCreation(id: string, headers: Record<string, string>) {
  const params = new URLSearchParams({ resource: "laboratory-analyses", resourceId: id, action: "CREATE", page: "0", size: "1" });
  const result = await apiRequest<{ content: CreationAudit[] }>(`audit-logs?${params}`, { headers });
  if (!Array.isArray(result.content) || result.content.length > 1) throw new Error("Respuesta de autoría inválida.");
  const entry = result.content[0];
  if (!entry) return { email: null, occurredAt: null };
  if (entry.resource !== "laboratory-analyses" || entry.resourceId !== id || entry.action !== "CREATE"
    || typeof entry.actorEmail !== "string" || !entry.actorEmail.trim()
    || typeof entry.occurredAt !== "string" || !Number.isFinite(Date.parse(entry.occurredAt))) {
    throw new Error("Respuesta de autoría inválida.");
  }
  return { email: entry.actorEmail, occurredAt: entry.occurredAt };
}

async function getFilteredTests(page: number, filters: TestFilters, headers: Record<string, string>) {
  const rows: LaboratoryAnalysis[] = [];
  const creations: Record<string, TestCreation> = {};
  // The API does not support these filters. Match the entire catalog before paginating.
  for (let index = 0, totalPages = 1; index < totalPages; index++) {
    const result = await apiRequest<unknown>(`laboratory-analyses?page=${index}&size=100`, { headers });
    if (!isAnalysesPage(result, { page: index, size: 100 })) throw new Error("Respuesta de pruebas inválida.");
    rows.push(...result.content);
    totalPages = result.totalPages;
  }
  if (rows.length) {
    for (let index = 0, totalPages = 1; index < totalPages; index++) {
      const result = await apiRequest<{ content: CreationAudit[]; page: number; totalPages: number }>(
        `audit-logs?resource=laboratory-analyses&action=CREATE&page=${index}&size=100`, { headers });
      if (!Array.isArray(result.content) || result.page !== index || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0) {
        throw new Error("Respuesta de autoría inválida.");
      }
      for (const entry of result.content) {
        if (!entry || entry.resource !== "laboratory-analyses" || entry.action !== "CREATE" || typeof entry.resourceId !== "string"
          || typeof entry.actorEmail !== "string" || !entry.actorEmail.trim()
          || typeof entry.occurredAt !== "string" || !Number.isFinite(Date.parse(entry.occurredAt))) throw new Error("Respuesta de autoría inválida.");
        // Audit results are newest first, matching the unfiltered creation lookup.
        creations[entry.resourceId] ??= { email: entry.actorEmail, occurredAt: entry.occurredAt };
      }
      totalPages = result.totalPages;
    }
  }
  const matches = rows.filter(row => matchesTestFilters(row, creations[row.id], filters));
  const size = DEFAULT_ANALYSIS_PAGE_SIZE;
  const content = matches.slice(page * size, (page + 1) * size);
  return {
    analyses: { content, page, size, totalElements: matches.length, totalPages: Math.ceil(matches.length / size) },
    creations: Object.fromEntries(content.map(row => [row.id, creations[row.id] ?? { email: null, occurredAt: null }])),
  };
}

export async function getSuperadminTests(page: number, filters: TestFilters = EMPTY_TEST_FILTERS) {
  await requireUser("SUPER_ADMIN");
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  const headers = { Authorization: `Bearer ${token}` };
  const pagination = { page, size: DEFAULT_ANALYSIS_PAGE_SIZE };

  try {
    if (hasTestFilters(filters)) {
      const [data, categories] = await Promise.all([getFilteredTests(page, filters, headers), getCategories(headers)]);
      if (page > 0 && page >= data.analyses.totalPages) redirect(testsPageUrl(Math.max(0, data.analyses.totalPages - 1), filters));
      return { ...data, categories, filters };
    }
    const [analyses, categories] = await Promise.all([
      apiRequest<unknown>(`laboratory-analyses?page=${page}&size=${pagination.size}`, { headers }),
      getCategories(headers),
    ]);
    if (!isAnalysesPage(analyses, pagination)) throw new Error("Respuesta de pruebas inválida.");
    if (page > 0 && page >= analyses.totalPages) {
      const lastPage = Math.max(0, analyses.totalPages - 1);
      redirect(testsPageUrl(lastPage, filters));
    }
    // Only read creation records for the (at most ten) tests on the current page.
    // Keep audit snapshots and personal data out of the public catalog contract.
    const creations = Object.fromEntries(await Promise.all(analyses.content.map(async analysis =>
      [analysis.id, await getCreation(analysis.id, headers)] as const)));
    return { analyses, categories, creations, filters };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  }
}
