import { cookies } from "next/headers";
import { getCurrentUser, SESSION_COOKIE } from "@/features/auth/services/session";
import { ApiError } from "@/lib/api/api-client";
import { createImpactExport } from "@/features/superadmin/services/impact-export";
import { validImpactPeriod, type ImpactReport } from "@/features/superadmin/utils/impact-export";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Tu sesión ha vencido. Inicia sesión nuevamente." }, { status: 401 });
    if (!user.roles.includes("SUPER_ADMIN")) return Response.json({ error: "No tienes permiso para exportar reportes." }, { status: 403 });
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return Response.json({ error: "Tu sesión ha vencido." }, { status: 401 });
    const params = new URL(request.url).searchParams;
    const report = params.get("report");
    const period = { from: params.get("from") ?? "", to: params.get("to") ?? "" };
    if (!report || !["summary", "ranking", "activity"].includes(report) || !validImpactPeriod(period)) {
      return Response.json({ error: "Selecciona un reporte y un período válido de hasta 366 días." }, { status: 400 });
    }
    const csv = await createImpactExport(report as ImpactReport, period, token);
    return new Response(csv, { headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="impacto-${report}-${period.from}-${period.to}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    const status = error instanceof ApiError && [401, 403].includes(error.status) ? error.status : 502;
    return Response.json({ error: status === 401 ? "Tu sesión ha vencido. Inicia sesión nuevamente." : status === 403 ? "No tienes permiso para consultar estos datos." : "No se pudo generar el reporte. Inténtalo nuevamente." }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
