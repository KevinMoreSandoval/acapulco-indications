import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { getUserHome, type AuthenticatedUser } from "../types/session";

export const SESSION_COOKIE = "acapulco_session";

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return await apiRequest<AuthenticatedUser>("auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function requireUser(role?: string): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (role && !user.roles.includes(role)) redirect(getUserHome(user));
  return user;
}
