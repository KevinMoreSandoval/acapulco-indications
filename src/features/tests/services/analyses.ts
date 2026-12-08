import "server-only";

import { notFound } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import type { AnalysisDetail, AnalysisSection, AnalysisType, LaboratoryAnalysis } from "../types/analysis";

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
  const [analyses, categories] = await Promise.all([
    readAllPages<LaboratoryAnalysis>("laboratory-analyses"),
    readAllPages<AnalysisType>("analysis-types"),
  ]);
  return { analyses: analyses.filter(analysis => analysis.status === "PUBLISHED"), categories };
}

const sections = [
  { path: "instructions", field: "instruction", title: "Instrucciones" },
  { path: "conditions", field: "condition", title: "Condiciones" },
  { path: "indications", field: "indication", title: "Indicaciones" },
  { path: "interpretations", field: "interpretation", title: "Interpretaciones" },
] as const;

export async function getPublicAnalysis(id: string): Promise<AnalysisDetail> {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const path = `laboratory-analyses/${id}`;
  try {
    const analysis = await apiRequest<LaboratoryAnalysis>(path);
    if (analysis.status !== "PUBLISHED") notFound();
    const detailSections: AnalysisSection[] = await Promise.all(sections.map(async section => {
      const rows = await readAllPages<{ id: number; displayOrder: number } & Record<string, unknown>>(`${path}/${section.path}`);
      return {
        title: section.title,
        items: rows.map(row => {
          if (typeof row[section.field] !== "string" || !Number.isInteger(row.displayOrder)) {
            throw new Error("Detalle de indicaciones inválido.");
          }
          return { id: row.id, text: row[section.field] as string, displayOrder: row.displayOrder };
        }).sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
      };
    }));
    return { analysis, sections: detailSections };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
