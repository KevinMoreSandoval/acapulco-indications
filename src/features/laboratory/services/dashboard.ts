import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { requireUser, SESSION_COOKIE } from "@/features/auth/services/session";
import { readLaboratoryMetrics } from "../utils/dashboard-metrics";

export async function getLaboratoryDashboardMetrics() {
  await requireUser("ADMIN");
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");

  try {
    return await readLaboratoryMetrics(page => apiRequest(`laboratory-analyses?page=${page}&size=100`, {
      headers: { Authorization: `Bearer ${token}` },
    }));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    throw error;
  }
}
