"use server";

import { revalidatePath } from "next/cache";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { getUsersContext } from "./services/users";
import { validateUser } from "./utils/validate-user";
import type { UserActionResult, UserFormValues } from "./types/user";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function failure(error: unknown): UserActionResult {
  if (error instanceof ApiError) {
    if (error.status === 401) return { success: false, expired: true, error: "Tu sesión venció. Inicia sesión nuevamente." };
    if (error.status === 403) return { success: false, error: "No tienes permisos para realizar esta acción." };
    if (error.status === 409) return { success: false, error: "No se pudo guardar el cambio: el correo ya está registrado o la cuenta no permite esta operación." };
    if (error.status === 404) return { success: false, error: "El usuario ya no está disponible. Actualiza el listado." };
    if (error.status === 400) return { success: false, error: "Revisa los datos y los roles seleccionados." };
    if (error.status === 503) return { success: false, error: "No se pudo enviar el correo de invitación. Revisa la configuración de Gmail e intenta nuevamente." };
  }
  return { success: false, error: "No se pudo completar la operación. Intenta nuevamente." };
}

export async function saveUser(id: string | null, values: UserFormValues): Promise<UserActionResult> {
  if (id !== null && (typeof id !== "string" || !uuid.test(id))) return { success: false, error: "Usuario inválido." };
  if (!values || ![values.firstName, values.lastName, values.email].every(value => typeof value === "string")
    || !Array.isArray(values.roleIds) || values.roleIds.length > 100
    || !values.roleIds.every(role => typeof role === "string" && uuid.test(role))) return { success: false, error: "Datos de usuario inválidos." };
  if (Object.keys(validateUser(values)).length) return { success: false, error: "Revisa los campos del formulario." };
  const context = await getUsersContext([]);
  const required = [id ? "USERS_UPDATE" : "USERS_CREATE", "USER_ROLES_MANAGE"];
  if (!required.every(permission => context.user.permissions.includes(permission))) return failure(new ApiError(403));
  try {
    await apiRequest(`user-management${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      headers: { ...context.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ firstName: values.firstName.trim(), lastName: values.lastName.trim(),
        email: values.email.trim(), roleIds: values.roleIds }),
    });
  } catch (error) { return failure(error); }
  revalidatePath("/superadmin/usuarios");
  revalidatePath("/superadmin");
  return { success: true };
}

export async function deleteUser(id: string): Promise<UserActionResult> {
  if (typeof id !== "string" || !uuid.test(id)) return { success: false, error: "Usuario inválido." };
  const context = await getUsersContext([]);
  if (!["USERS_DELETE", "USER_ROLES_MANAGE"].every(permission => context.user.permissions.includes(permission))) return failure(new ApiError(403));
  try { await apiRequest(`user-management/${id}`, { method: "DELETE", headers: context.headers }); }
  catch (error) { return failure(error); }
  revalidatePath("/superadmin/usuarios");
  revalidatePath("/superadmin");
  return { success: true };
}

export async function resendInvitation(id: string): Promise<UserActionResult> {
  if (typeof id !== "string" || !uuid.test(id)) return { success: false, error: "Usuario inválido." };
  const context = await getUsersContext([]);
  if (!["USERS_CREATE", "USER_ROLES_MANAGE"].every(permission => context.user.permissions.includes(permission))) return failure(new ApiError(403));
  try {
    await apiRequest(`user-management/${id}/invitation`, { method: "POST", headers: context.headers });
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) return { success: false, error: "Esta cuenta no tiene una invitación pendiente válida. Actualiza el listado." };
    if (error instanceof ApiError && error.status === 429) return { success: false, error: "Espera un minuto antes de reenviar la invitación." };
    return failure(error);
  }
  revalidatePath("/superadmin/usuarios");
  return { success: true };
}
