"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getCurrentUser, SESSION_COOKIE } from "@/features/auth/services/session";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { isUuid } from "@/shared/utils/uuid";
import { analysisSections, isSectionKey, MAX_ANALYSIS_CONTENT_LENGTH, type AnalysisSectionKey } from "../config/analysis-sections";
import type { AnalysisMutationResult } from "../types/analysis";

function validId(id: unknown): id is number { return Number.isSafeInteger(id) && Number(id) > 0; }

async function mutate(id: string, permission: string, path: string, method: string, body?: object,
  messages?: { invalid: string; conflict: string }): Promise<AnalysisMutationResult> {
  try {
    const user = await getCurrentUser();
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!user || !token) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
    if (!user.roles.includes("ADMIN") || !user.permissions.includes(permission)) {
      return { success: false, error: "No tienes permiso para realizar esta acción." };
    }
    await apiRequest(path, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
      if (error.status === 403) return { success: false, error: "No tienes permiso para realizar esta acción." };
      if (error.status === 404) return { success: false, error: "La prueba o el contenido ya no existe. Actualiza la página." };
      if (error.status === 400) return { success: false, error: messages?.invalid ?? `Revisa el contenido; no debe superar ${MAX_ANALYSIS_CONTENT_LENGTH} caracteres.` };
      if (error.status === 409) return { success: false, error: error.detail ?? messages?.conflict
        ?? "No se pudo guardar el contenido porque entra en conflicto con los datos registrados. Revisa el contenido antes de volver a intentarlo." };
      if (error.status >= 500) return { success: false, error: "El servicio no está disponible en este momento. Tus cambios no se guardaron. Intenta nuevamente en unos minutos." };
    }
    return { success: false, error: "No se pudo completar la operación. Comprueba tu conexión e inténtalo de nuevo." };
  }
  for (const path of [`/admin/pruebas/${id}`, "/admin/pruebas", "/admin", "/superadmin", "/test-indications", `/test-indications/${id}`]) revalidatePath(path);
  return { success: true };
}

export async function saveAnalysisContent(input: { analysisId: string; section: AnalysisSectionKey; itemId?: number; text: string; displayOrder: number }): Promise<AnalysisMutationResult> {
  if (!input || !isUuid(input.analysisId) || !isSectionKey(input.section)
    || (input.itemId !== undefined && !validId(input.itemId))) return { success: false, error: "Contenido inválido." };
  if (typeof input.text !== "string" || !input.text.trim() || input.text.trim().length > MAX_ANALYSIS_CONTENT_LENGTH) {
    return { success: false, error: `El contenido debe tener hasta ${MAX_ANALYSIS_CONTENT_LENGTH} caracteres.` };
  }
  if (!Number.isSafeInteger(input.displayOrder) || input.displayOrder < 0 || input.displayOrder > 2147483647) {
    return { success: false, error: "No se pudo determinar el orden del contenido." };
  }
  const section = analysisSections.find(section => section.key === input.section)!;
  return mutate(input.analysisId, input.itemId ? "CATALOG_UPDATE" : "CATALOG_CREATE",
    `laboratory-analyses/${input.analysisId}/${input.section}${input.itemId ? `/${input.itemId}` : ""}`,
    input.itemId ? "PUT" : "POST", { [section.field]: input.text.trim(), displayOrder: input.displayOrder });
}

export async function deleteAnalysisContent(analysisId: string, section: AnalysisSectionKey, itemId: number): Promise<AnalysisMutationResult> {
  if (!isUuid(analysisId) || !isSectionKey(section) || !validId(itemId)) return { success: false, error: "Contenido inválido." };
  return mutate(analysisId, "CATALOG_DELETE", `laboratory-analyses/${analysisId}/${section}/${itemId}`, "DELETE");
}

export async function changeAnalysisPublication(analysisId: string, status: "DRAFT" | "PUBLISHED"): Promise<AnalysisMutationResult> {
  if (!isUuid(analysisId) || !["DRAFT", "PUBLISHED"].includes(status)) return { success: false, error: "Estado inválido." };
  return mutate(analysisId, "CATALOG_PUBLISH", `laboratory-analyses/${analysisId}/publication`, "PUT", { status }, {
    invalid: "El estado solicitado no es válido. Cierra esta ventana y vuelve a intentar el cambio.",
    conflict: status === "PUBLISHED"
      ? "No se puede publicar la prueba. Verifica que tenga al menos una condición, una indicación y una interpretación, y vuelve a intentarlo."
      : "No se pudo pasar la prueba a borrador. Cierra esta ventana y vuelve a intentar el cambio.",
  });
}
