export const MAX_ANALYSIS_CONTENT_LENGTH = 157;

export const analysisSections = [
  { key: "conditions", field: "condition", label: "Condiciones", singular: "condición", description: "Define las condiciones necesarias para realizar la prueba." },
  { key: "indications", field: "indication", label: "Indicaciones", singular: "indicación", description: "Registra las indicaciones específicas de esta prueba." },
  { key: "interpretations", field: "interpretation", label: "Interpretaciones", singular: "interpretación", description: "Organiza la información para interpretar los resultados." },
] as const;

export type AnalysisSectionKey = typeof analysisSections[number]["key"];
export type AnalysisDetailItem = { id: number; text: string; displayOrder: number };
export function isSectionKey(value: unknown): value is AnalysisSectionKey {
  return analysisSections.some(section => section.key === value);
}
