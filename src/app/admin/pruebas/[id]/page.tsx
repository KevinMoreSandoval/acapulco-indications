import type { Metadata } from "next";
import { getManagedAnalysis } from "@/features/laboratory/services/analysis-detail";
import ManagedAnalysisScreen from "@/features/laboratory/components/managed-analysis-screen";

export const metadata: Metadata = { title: "Gestionar prueba | Centro de Salud Acapulco" };

export default async function ManagedAnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ManagedAnalysisScreen {...await getManagedAnalysis(id)} />;
}
