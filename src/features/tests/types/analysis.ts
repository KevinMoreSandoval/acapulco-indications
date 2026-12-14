export type AnalysisType = { id: number; name: string; description: string | null; code?: string | null };
export type SampleType = { id: number; name: string; description: string | null };

export type LaboratoryAnalysis = {
  id: string;
  name: string;
  description: string | null;
  createdAt?: string | null;
  archivedAt?: string | null;
  analysisTypeId: number | null;
  sampleTypeIds?: number[];
  status: "DRAFT" | "PUBLISHED";
};

export type AnalysisSection = {
  key: "conditions" | "indications" | "interpretations" | "samples";
  title: string;
  items: { id: number; text: string; displayOrder: number }[];
};

export type AnalysisDetail = { analysis: LaboratoryAnalysis; sections: AnalysisSection[] };

export type AnalysisPopularity = { analysisId: string; visits: number };
