"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getCurrentUser, SESSION_COOKIE } from "@/features/auth/services/session";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { validateAnalysis } from "../utils/analysis";
import type { AnalysisFormValues, CreateAnalysisResult } from "../types/analysis";

export async function createLaboratoryAnalysis(values: AnalysisFormValues): Promise<CreateAnalysisResult> {
  if (!values || ![values.name, values.description, values.analysisTypeId].every(value => typeof value === "string")
    || Object.keys(validateAnalysis(values)).length) {
    return { success: false, error: "Revisa el nombre, la descripción y la categoría de la prueba." };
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
      body: JSON.stringify({ name: values.name.trim(), description: values.description.trim() || null, analysisTypeId: Number(values.analysisTypeId) }),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
      if (error.status === 403) return { success: false, error: "No tienes permiso para crear pruebas." };
      if (error.status === 400 || error.status === 404) return { success: false, error: "Revisa los datos. La categoría seleccionada debe existir." };
      if (error.status === 409) return { success: false, error: "No se pudo crear la prueba porque existe un conflicto con los datos registrados." };
    }
    return { success: false, error: "No se pudo crear la prueba. Intenta nuevamente." };
  }
  revalidatePath("/admin/pruebas");
  revalidatePath("/admin");
  revalidatePath("/superadmin");
  return { success: true };
}
