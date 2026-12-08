import { apiRequest, ApiError } from "@/lib/api/api-client";
import { UUID_PATTERN } from "@/features/tests/utils/visitor";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get("origin");
  let originAllowed = !origin;
  try {
    if (origin) originAllowed = new URL(origin).host === request.headers.get("host");
  } catch {
    originAllowed = false;
  }
  if (!originAllowed || request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ message: "Origen no permitido." }, { status: 403 });
  }
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return Response.json({ message: "Prueba inválida." }, { status: 400 });
  }
  let visitorId: unknown;
  try {
    const body = await request.json();
    visitorId = body?.visitorId;
  } catch {
    return Response.json({ message: "Solicitud inválida." }, { status: 400 });
  }
  if (typeof visitorId !== "string" || !UUID_PATTERN.test(visitorId)) {
    return Response.json({ message: "Visitante inválido." }, { status: 400 });
  }
  try {
    // Public event; do not forward the browser's cookie, Authorization or timestamp.
    await apiRequest<void>(`laboratory-analyses/${id}/views`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId }),
    });
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = error instanceof ApiError && error.status === 404 ? 404 : 503;
    return Response.json({ message: "No se pudo registrar la visita." }, { status });
  }
}
