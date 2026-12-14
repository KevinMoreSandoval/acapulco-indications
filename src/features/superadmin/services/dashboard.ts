import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { requireUser, SESSION_COOKIE } from "@/features/auth/services/session";
import { getUserHome } from "@/features/auth/types/session";
import type { SuperadminDashboardMetrics } from "../types/dashboard";
import { isUuid } from "@/shared/utils/uuid";

export async function getDashboardMetrics(): Promise<SuperadminDashboardMetrics> {
  await requireUser("SUPER_ADMIN");
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");

  try {
    const metrics = await apiRequest<SuperadminDashboardMetrics>("statistics/dashboard", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const counts = [metrics.totalTests, metrics.publishedTests, metrics.draftTests, metrics.activeUsers, metrics.visitsLast30Days];
    const isCount = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0;
    if (!counts.every(isCount)
      || metrics.totalTests !== metrics.publishedTests + metrics.draftTests
      || !Array.isArray(metrics.testsByCategory) || !Array.isArray(metrics.mostViewed)
      || !metrics.testsByCategory.every(item => item && (item.categoryId === null || (isCount(item.categoryId) && item.categoryId > 0))
        && typeof item.name === "string" && isCount(item.totalTests))
      || metrics.testsByCategory.reduce((sum, item) => sum + item.totalTests, 0) !== metrics.totalTests
      || !metrics.mostViewed.every(item => item && isUuid(item.analysisId)
        && typeof item.name === "string" && isCount(item.visits) && item.visits > 0
        && isCount(item.uniqueVisitors) && item.uniqueVisitors <= item.visits)
      || metrics.mostViewed.length > 8
      || metrics.mostViewed.reduce((sum, item) => sum + item.visits, 0) > metrics.visitsLast30Days) {
      throw new Error("Respuesta de indicadores inválida.");
    }
    return metrics;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login");
    if (error instanceof ApiError && error.status === 403) {
      const user = await requireUser();
      const home = getUserHome(user);
      if (home !== "/superadmin") redirect(home);
    }
    throw error;
  }
}
