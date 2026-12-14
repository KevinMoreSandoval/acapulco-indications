import type { AnalysisType, LaboratoryAnalysis, SampleType } from "@/features/tests/types/analysis";

export type AnalysesPage = {
  content: LaboratoryAnalysis[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
export type AnalysisPagination = { page: number; size: number };
export type AnalysisFormValues = { name: string; description: string; analysisTypeId: string; sampleTypeIds: number[] };
export type AnalysisFormErrors = Partial<Record<keyof AnalysisFormValues, string>>;
export type AnalysisMutationResult = { success: true } | { success: false; error: string; expired?: boolean };
export type AnalysisFilters = { query: string; category: string; status: string; from?: string; to?: string };
export type AnalysesScreenData = { analyses: AnalysesPage; categories: AnalysisType[]; sampleTypes: SampleType[]; canCreate: boolean; canUpdate: boolean; canDelete: boolean; filters: AnalysisFilters };
