import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { requireUser, SESSION_COOKIE } from "@/features/auth/services/session";
import type { UserFilters, UserRole, UsersPage } from "../types/user";

export async function getUsersContext(permissions: string[]) {
  const user = await requireUser("SUPER_ADMIN");
  if (!permissions.every(permission => user.permissions.includes(permission))) throw new ApiError(403);
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  return { user, headers: { Authorization: `Bearer ${token}` } };
}

export async function getUsersData(filters: UserFilters) {
  const context = await getUsersContext(["USERS_READ"]);
  const params = new URLSearchParams({ page: String(filters.page), size: "20", search: filters.search });
  if (filters.active === "true" || filters.active === "false") params.set("active", filters.active);
  if (filters.roleId) params.set("roleId", filters.roleId);
  try {
    const roles: UserRole[] = [];
    if (context.user.permissions.includes("ROLES_READ")) {
      let page = 0;
      let totalPages = 1;
      do {
        const response = await apiRequest<{ content: UserRole[]; totalPages: number }>(`roles?page=${page}&size=100`, { headers: context.headers });
        roles.push(...response.content);
        totalPages = response.totalPages;
        page++;
      } while (page < totalPages);
    }
    const users = await apiRequest<UsersPage>(`user-management?${params}`, { headers: context.headers });
    if (users.page > 0 && users.page >= users.totalPages) {
      params.set("page", String(Math.max(0, users.totalPages - 1)));
      params.delete("size");
      redirect(`/superadmin/usuarios?${params}`);
    }
    return { users, roles, currentEmail: context.user.email, permissions: context.user.permissions };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  }
}
