"use server";

import { apiRequest, ApiError } from "@/lib/api/api-client";
import { validatePasswordSetup } from "./utils/validate-password-setup";

export async function completePasswordSetup(token: string, password: string, confirmation: string): Promise<{ success: true } | { success: false; error: string; invalidLink?: boolean }> {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return { success: false, invalidLink: true, error: "El enlace no es válido. Solicita una nueva invitación al administrador." };
  if (typeof password !== "string" || typeof confirmation !== "string") return { success: false, error: "Ingresa y confirma tu contraseña." };
  const error = validatePasswordSetup(password, confirmation);
  if (error) return { success: false, error };
  try {
    await apiRequest<void>("auth/password-setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
    return { success: true };
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 400) return { success: false, invalidLink: true, error: "El enlace venció, ya fue utilizado o no es válido. Solicita una nueva invitación al administrador." };
    if (cause instanceof ApiError && cause.status === 429) return { success: false, error: "Demasiados intentos. Espera unos minutos antes de volver a intentar." };
    return { success: false, error: "No se pudo guardar la contraseña. Intenta nuevamente." };
  }
}
