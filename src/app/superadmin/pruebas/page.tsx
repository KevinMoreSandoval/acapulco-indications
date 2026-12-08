import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { requireUser } from "@/features/auth/services/session";
import SuperadminModuleScreen from "@/features/superadmin/components/module-screen";

export const metadata: Metadata = { title: "Pruebas | Centro de Salud Acapulco" };

export default async function TestsPage() {
  await requireUser("SUPER_ADMIN");
  return <SuperadminModuleScreen title="Pruebas" description="Gestión de pruebas de laboratorio." icon={<FlaskConical size={28} />} />;
}
