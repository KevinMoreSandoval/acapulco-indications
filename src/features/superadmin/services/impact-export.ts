import "server-only";

import { apiRequest } from "@/lib/api/api-client";
import { isUuid } from "@/shared/utils/uuid";
import { toCsv, type ImpactPeriod, type ImpactReport } from "../utils/impact-export";

type ViewStatistics = { from: string; to: string; timezone: string; visits: number; uniqueVisitors: number;
  mostViewed: { analysisId: string; name: string; visits: number; uniqueVisitors: number }[] };
type Activity = { occurredAt: string; actorId: string | null; actorEmail: string; action: string; resourceId: string;
  resource: string; analysisId: string | null };
const isCount = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0;

export async function createImpactExport(report: ImpactReport, period: ImpactPeriod, token: string) {
  const headers = { Authorization: `Bearer ${token}` };
  if (report === "activity") {
    const rows: (string | number | null)[][] = [["desde", "hasta", "zona_horaria", "fecha_hora_utc", "usuario_id", "usuario_correo", "accion", "recurso", "registro_id", "prueba_id"]];
    const params = new URLSearchParams({ from: `${period.from}T00:00:00-05:00`, to: `${period.to}T23:59:59.999999999-05:00`, size: "100" });
    const catalogResources = new Set(["laboratory-analyses", "laboratory-analysis-conditions", "laboratory-analysis-indications", "laboratory-analysis-interpretations", "analysis-types", "sample-types"]);
    for (let page = 0, totalPages = 1; page < totalPages; page++) {
      params.set("page", String(page));
      const result = await apiRequest<{ content: Activity[]; page: number; totalPages: number }>(`audit-logs?${params}`, { headers });
      if (!Array.isArray(result.content) || result.page !== page || !Number.isSafeInteger(result.totalPages) || result.totalPages < 0) throw new Error("Respuesta de auditoría inválida.");
      for (const entry of result.content) {
        if (!entry || typeof entry.resource !== "string" || typeof entry.resourceId !== "string"
          || typeof entry.actorEmail !== "string" || typeof entry.action !== "string"
          || typeof entry.occurredAt !== "string" || !Number.isFinite(Date.parse(entry.occurredAt))
          || (entry.actorId !== null && !isUuid(entry.actorId)) || (entry.analysisId !== null && !isUuid(entry.analysisId))) throw new Error("Respuesta de auditoría inválida.");
        if (!catalogResources.has(entry.resource) && !entry.analysisId) continue;
        rows.push([period.from, period.to, "America/Lima", new Date(entry.occurredAt).toISOString(), entry.actorId, entry.actorEmail, entry.action, entry.resource, entry.resourceId, entry.analysisId]);
      }
      totalPages = result.totalPages;
    }
    return toCsv(rows);
  }

  const params = new URLSearchParams({ ...period, limit: "100" });
  const data = await apiRequest<ViewStatistics>(`statistics/views?${params}`, { headers });
  if (!data || data.from !== period.from || data.to !== period.to || data.timezone !== "America/Lima"
    || !isCount(data.visits) || !isCount(data.uniqueVisitors) || data.uniqueVisitors > data.visits
    || !Array.isArray(data.mostViewed) || data.mostViewed.length > 100
    || !data.mostViewed.every(row => row && isUuid(row.analysisId) && typeof row.name === "string"
      && isCount(row.visits) && row.visits > 0 && isCount(row.uniqueVisitors) && row.uniqueVisitors <= row.visits)) throw new Error("Respuesta de uso inválida.");
  if (report === "ranking") {
    return toCsv([["desde", "hasta", "zona_horaria", "posicion", "prueba_id", "prueba", "visitas", "visitantes_unicos_por_prueba"],
      ...data.mostViewed.map((row, index) => [data.from, data.to, data.timezone, index + 1, row.analysisId, row.name, row.visits, row.uniqueVisitors])]);
  }
  return toCsv([["desde", "hasta", "zona_horaria", "visitas", "visitantes_unicos", "visitas_por_visitante", "generado_en_utc"],
    [data.from, data.to, data.timezone, data.visits, data.uniqueVisitors,
      data.uniqueVisitors ? Number((data.visits / data.uniqueVisitors).toFixed(2)) : 0, new Date().toISOString()]]);
}
