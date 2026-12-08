"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { SESSION_COOKIE } from "./services/session";
import type { LoginValues } from "./types/login";
import { getUserHome, type AuthenticatedUser } from "./types/session";
import { validateLogin } from "./utils/validate-login";

type LoginToken = { accessToken: string; tokenType: string; expiresAt: string; expiresIn: number };
type LoginResult = { error: string } | { destination: string };

export async function login(values: LoginValues): Promise<LoginResult> {
  if (!values || typeof values.email !== "string" || typeof values.password !== "string") {
    return { error: "Ingresa un correo y una contraseña válidos." };
  }
  const credentials = { email: values.email.trim(), password: values.password };
  if (Object.keys(validateLogin(credentials)).length) return { error: "Revisa el correo y la contraseña." };

  try {
    const token = await apiRequest<LoginToken>("auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const expires = new Date(token.expiresAt);
    if (token.tokenType !== "Bearer" || !token.accessToken || !Number.isFinite(expires.getTime()) || expires.getTime() <= Date.now()) {
      return { error: "El servicio devolvió una sesión inválida. Intenta nuevamente." };
    }
    const user = await apiRequest<AuthenticatedUser>("auth/me", {
      headers: { Authorization: `Bearer ${token.accessToken}` },
    });
    (await cookies()).set(SESSION_COOKIE, token.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires,
    });
    return { destination: getUserHome(user) };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { error: "Correo o contraseña incorrectos, o cuenta inactiva." };
      if (error.status === 429) {
        const seconds = Number(error.retryAfter);
        return { error: Number.isSafeInteger(seconds) && seconds > 0
          ? `Demasiados intentos. Intenta nuevamente en ${seconds} segundos.`
          : "Demasiados intentos. Espera unos minutos antes de volver a intentar." };
      }
    }
    return { error: "No se pudo conectar con el servicio de autenticación. Intenta nuevamente." };
  }
}

export async function logout(): Promise<string> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await apiRequest<void>("auth/logout", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        // Keep the cookie so revocation can be retried instead of silently leaving a valid token behind.
        return "No se pudo cerrar la sesión. Intenta nuevamente.";
      }
    }
  }
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
