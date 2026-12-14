import "server-only";

import { notFound } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { isUuid } from "@/shared/utils/uuid";
import type { AnalysisDetail, AnalysisPopularity, AnalysisSection, AnalysisType, LaboratoryAnalysis, SampleType } from "../types/analysis";

type Page<T> = { content: T[]; page: number; totalPages: number };

// The API has no search/type filters. Load every page so filtering never hides matches.
async function readAllPages<T>(path: string): Promise<T[]> {
  const result: T[] = [];
  let page = 0;
  let totalPages = 1;
  do {
    const response = await apiRequest<Page<T>>(`${path}?page=${page}&size=100`);
    if (!Array.isArray(response.content) || response.page !== page
      || !Number.isSafeInteger(response.totalPages) || response.totalPages < 0) {
      throw new Error("Respuesta paginada inválida.");
    }
    result.push(...response.content);
    totalPages = response.totalPages;
    page++;
  } while (page < totalPages);
  return result;
}

export async function getPublicCatalog() {
  // No Authorization header: even administrators see only published tests here.
  const [analyses, categories, popularity] = await Promise.all([
    readAllPages<LaboratoryAnalysis>("laboratory-analyses"),
    readAllPages<AnalysisType>("analysis-types"),
    readPublicPopularity(),
  ]);
  if (!analyses.every(analysis => analysis && isUuid(analysis.id))) throw new Error("Respuesta de pruebas inválida.");
  return { analyses: analyses.filter(analysis => analysis.status === "PUBLISHED"), categories, popularity };
}

async function readPublicPopularity(): Promise<AnalysisPopularity[]> {
  const response = await apiRequest<unknown>("statistics/views/public-ranking");
  if (!Array.isArray(response)) throw new Error("Respuesta de popularidad inválida.");
  const seen = new Set<string>();
  return response.map((item: unknown) => {
    if (typeof item !== "object" || item === null) throw new Error("Respuesta de popularidad inválida.");
    const record = item as Record<string, unknown>;
    if (!isUuid(record.analysisId)
      || !Number.isSafeInteger(record.visits) || Number(record.visits) < 0
      || seen.has(record.analysisId.toLowerCase())) {
      throw new Error("Respuesta de popularidad inválida.");
    }
    const analysisId = record.analysisId.toLowerCase();
    seen.add(analysisId);
    return { analysisId, visits: Number(record.visits) };
  });
}

const sections = [
  { path: "conditions", field: "condition", title: "Condiciones" },
  { path: "indications", field: "indication", title: "Indicaciones" },
  { path: "interpretations", field: "interpretation", title: "Interpretaciones" },
] as const;

export async function getPublicAnalysis(id: string): Promise<AnalysisDetail> {
  if (!isUuid(id)) notFound();
  const path = `laboratory-analyses/${id}`;
  try {
    const analysis = await apiRequest<LaboratoryAnalysis>(path);
    if (!isUuid(analysis.id) || analysis.id.toLowerCase() !== id.toLowerCase() || analysis.status !== "PUBLISHED") notFound();
    const detailSections: AnalysisSection[] = await Promise.all(sections.map(async section => {
      const rows = await readAllPages<{ id: number; displayOrder: number } & Record<string, unknown>>(`${path}/${section.path}`);
      return {
        key: section.path,
        title: section.title,
        items: rows.map(row => {
          if (typeof row[section.field] !== "string" || !Number.isInteger(row.displayOrder)) {
            throw new Error("Detalle de indicaciones inválido.");
          }
          return { id: row.id, text: row[section.field] as string, displayOrder: row.displayOrder };
        }).sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
      };
    }));
    const samples = await Promise.all((analysis.sampleTypeIds ?? []).map(id => apiRequest<SampleType>(`sample-types/${id}`)));
    detailSections.splice(2, 0, {
      key: "samples", title: "Tipo de muestra",
      items: samples.map((sample, index) => ({ id: sample.id, text: sample.name, displayOrder: index })),
    });
    return { analysis, sections: detailSections };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
