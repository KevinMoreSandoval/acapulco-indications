import type { Metadata } from "next";
import AnalysesScreen from "@/features/laboratory/components/analyses-screen";
import { getLaboratoryAnalyses } from "@/features/laboratory/services/analyses";
import { parseAnalysisPagination } from "@/features/laboratory/utils/analysis";

export const metadata: Metadata = { title: "Pruebas de laboratorio | Centro de Salud Acapulco" };

export default async function LaboratoryTestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pagination = parseAnalysisPagination(await searchParams);
  const data = await getLaboratoryAnalyses(pagination);
  return <AnalysesScreen {...data} />;
}
