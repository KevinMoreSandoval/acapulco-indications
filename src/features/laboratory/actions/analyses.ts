"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getCurrentUser, SESSION_COOKIE } from "@/features/auth/services/session";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { isUuid } from "@/shared/utils/uuid";
import { validateAnalysis } from "../utils/analysis";
import type { AnalysisFormValues, AnalysisMutationResult } from "../types/analysis";

export async function createLaboratoryAnalysis(values: AnalysisFormValues): Promise<AnalysisMutationResult> {
  if (!values || ![values.name, values.description, values.analysisTypeId].every(value => typeof value === "string")
    || Object.keys(validateAnalysis(values)).length) {
    return { success: false, error: "Revisa el nombre, la descripción, la categoría y los tipos de muestra de la prueba." };
  }
  try {
    const user = await getCurrentUser();
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!user || !token) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
    if (!user.roles.includes("ADMIN") || !user.permissions.includes("CATALOG_CREATE")) {
      return { success: false, error: "No tienes permiso para crear pruebas." };
    }
    await apiRequest("laboratory-analyses", {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: values.name.trim(), description: values.description.trim() || null, analysisTypeId: Number(values.analysisTypeId), sampleTypeIds: values.sampleTypeIds }),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
      if (error.status === 403) return { success: false, error: "No tienes permiso para crear pruebas." };
      if (error.status === 400 || error.status === 404) return { success: false, error: "Revisa los datos. La categoría y los tipos de muestra seleccionados deben existir." };
      if (error.status === 409) return { success: false, error: error.detail ?? "No se pudo crear la prueba porque existe un conflicto con los datos registrados." };
    }
    return { success: false, error: "No se pudo crear la prueba. Intenta nuevamente." };
  }
  revalidatePath("/admin/pruebas");
  revalidatePath("/admin");
  revalidatePath("/superadmin");
  return { success: true };
}

export async function updateLaboratoryAnalysis(id: string, values: AnalysisFormValues): Promise<AnalysisMutationResult> {
  if (!isUuid(id) || !values || ![values.name, values.description, values.analysisTypeId].every(value => typeof value === "string")
    || Object.keys(validateAnalysis(values)).length) {
    return { success: false, error: "Revisa el nombre, la descripción, la categoría y los tipos de muestra de la prueba." };
  }
  try {
    const user = await getCurrentUser();
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!user || !token) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
    if (!user.roles.includes("ADMIN") || !user.permissions.includes("CATALOG_UPDATE")) {
      return { success: false, error: "No tienes permiso para editar pruebas." };
    }
    await apiRequest(`laboratory-analyses/${id}`, {
      method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: values.name.trim(), description: values.description.trim() || null, analysisTypeId: Number(values.analysisTypeId), sampleTypeIds: values.sampleTypeIds }),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
      if (error.status === 403) return { success: false, error: "No tienes permiso para editar pruebas." };
      if (error.status === 400 || error.status === 404) return { success: false, error: "Revisa los datos. La categoría y los tipos de muestra seleccionados deben existir." };
      if (error.status === 409) return { success: false, error: error.detail ?? "No se pudo editar la prueba porque existe un conflicto con los datos registrados." };
    }
    return { success: false, error: "No se pudo editar la prueba. Intenta nuevamente." };
  }
  revalidatePath("/admin/pruebas");
  revalidatePath(`/admin/pruebas/${id}`);
  revalidatePath("/admin");
  revalidatePath("/superadmin");
  revalidatePath("/test-indications");
  revalidatePath(`/test-indications/${id}`);
  return { success: true };
}

export async function deleteLaboratoryAnalysis(id: string): Promise<AnalysisMutationResult> {
  const verb = "eliminar";
  if (!isUuid(id)) return { success: false, error: "Prueba inválida." };
  try {
    const user = await getCurrentUser();
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!user || !token) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
    if (!user.roles.includes("ADMIN") || !user.permissions.includes("CATALOG_DELETE")) {
      return { success: false, error: `No tienes permiso para ${verb} pruebas.` };
    }
    await apiRequest(`laboratory-analyses/${id}`, {
      method: "DELETE", headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
      if (error.status === 403) return { success: false, error: `No tienes permiso para ${verb} pruebas.` };
      if (error.status === 404) return { success: false, error: "La prueba ya no está disponible. Actualiza el listado." };
      if (error.status === 409) return { success: false, error: error.detail
        ?? "La prueba cambió mientras realizabas la operación. Actualiza el listado e inténtalo nuevamente." };
      if (error.status === 400 || error.status === 422) return { success: false, error: "El servidor rechazó los datos de la prueba. Actualiza el listado e inténtalo nuevamente." };
      if (error.status >= 500) {
        console.error("Error del backend al eliminar la prueba", { analysisId: id, status: error.status });
        return { success: false, error: `El servidor encontró un problema al ${verb} la prueba. Actualiza el listado para comprobar su estado antes de reintentar.` };
      }
    }
    console.error("Error de conexión al eliminar la prueba", { analysisId: id, error: error instanceof Error ? error.name : "UnknownError" });
    if (error instanceof Error && error.name === "TimeoutError") {
      return { success: false, error: "La operación tardó demasiado. Actualiza el listado para comprobar el estado de la prueba antes de reintentar." };
    }
    if (error instanceof TypeError) return { success: false, error: "No se pudo conectar con el servicio. Comprueba la conexión e intenta nuevamente." };
    return { success: false, error: `No se pudo ${verb} la prueba. Intenta nuevamente.` };
  }
  revalidatePath("/admin/pruebas");
  revalidatePath(`/admin/pruebas/${id}`);
  revalidatePath("/admin");
  revalidatePath("/superadmin");
  revalidatePath("/test-indications");
  revalidatePath(`/test-indications/${id}`);
  return { success: true };
}

