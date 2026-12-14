import type { Metadata } from "next";
import { requireUser } from "@/features/auth/services/session";
import ReportsScreen from "@/features/superadmin/components/reports-screen";
import { defaultImpactPeriod } from "@/features/superadmin/utils/impact-export";

export const metadata: Metadata = { title: "Reportes | Centro de Salud Acapulco" };

export default async function ReportsPage() {
  await requireUser("SUPER_ADMIN");
  return <ReportsScreen initialPeriod={defaultImpactPeriod()} />;
}
