import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { requireUser } from "@/features/auth/services/session";
import SuperadminModuleScreen from "@/features/superadmin/components/module-screen";

export const metadata: Metadata = { title: "Reportes | Centro de Salud Acapulco" };

export default async function ReportsPage() {
  await requireUser("SUPER_ADMIN");
  return <SuperadminModuleScreen title="Reportes" description="Consulta de reportes del laboratorio." icon={<ClipboardList size={28} />} />;
}
