import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AnalysesScreen from "@/features/laboratory/components/analyses-screen";
import { getLaboratoryAnalyses } from "@/features/laboratory/services/analyses";
import { analysisPageUrl, parseAnalysisFilters, parseAnalysisPagination } from "@/features/laboratory/utils/analysis";

export const metadata: Metadata = { title: "Pruebas de laboratorio | Centro de Salud Acapulco" };

export default async function LaboratoryTestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  if (params.archived !== undefined) redirect(analysisPageUrl(parseAnalysisPagination(params), parseAnalysisFilters(params)));
  const data = await getLaboratoryAnalyses(parseAnalysisPagination(params), parseAnalysisFilters(params));
  return <AnalysesScreen {...data} />;
}
