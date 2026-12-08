export type AnalysisType = { id: number; name: string; description: string | null };

export type LaboratoryAnalysis = {
  id: number;
  name: string;
  description: string | null;
  analysisTypeId: number | null;
  status: "DRAFT" | "PUBLISHED";
};

export type AnalysisSection = {
  title: string;
  items: { id: number; text: string; displayOrder: number }[];
};

export type AnalysisDetail = { analysis: LaboratoryAnalysis; sections: AnalysisSection[] };
