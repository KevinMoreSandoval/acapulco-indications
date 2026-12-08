import type { Metadata } from "next";
import LaboratoryHomeScreen from "@/features/laboratory/components/home-screen";
import { getLaboratoryDashboardMetrics } from "@/features/laboratory/services/dashboard";

export const metadata: Metadata = { title: "Administración | Centro de Salud Acapulco" };

export default async function AdminPage() {
  const metrics = await getLaboratoryDashboardMetrics();
  return <LaboratoryHomeScreen metrics={metrics} />;
}
