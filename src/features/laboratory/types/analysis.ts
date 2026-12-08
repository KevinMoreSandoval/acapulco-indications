import type { AnalysisType, LaboratoryAnalysis } from "@/features/tests/types/analysis";

export type AnalysesPage = {
  content: LaboratoryAnalysis[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
export type AnalysisPagination = { page: number; size: number };
export type AnalysisFormValues = { name: string; description: string; analysisTypeId: string };
export type AnalysisFormErrors = Partial<Record<keyof AnalysisFormValues, string>>;
export type CreateAnalysisResult = { success: true } | { success: false; error: string; expired?: boolean };
export type AnalysesScreenData = { analyses: AnalysesPage; categories: AnalysisType[]; canCreate: boolean };
