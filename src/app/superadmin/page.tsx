import type { Metadata } from "next";
import { SuperadminHomeScreen } from "@/features/superadmin/components";
import { getDashboardMetrics } from "@/features/superadmin/services/dashboard";

export const metadata: Metadata = { title: "Superadmin | Centro de Salud Acapulco" };

export default async function SuperadminPage() {
  const metrics = await getDashboardMetrics();
  return <SuperadminHomeScreen metrics={metrics} />;
}
