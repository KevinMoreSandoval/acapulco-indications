import AnalysisDetailScreen from "@/features/tests/components/analysis-detail";
import { getPublicAnalysis } from "@/features/tests/services/analyses";

export default async function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getPublicAnalysis(id);
  return <AnalysisDetailScreen {...detail} />;
}
