import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";

export default function AnalysisNotFound() {
  return <DSAEmptyState icon={<FlaskConical size={28} />} title="Prueba no disponible"
    description="La prueba no existe o no está disponible para tu cuenta."
    action={<Link href="/admin/pruebas">Volver a las pruebas</Link>} />;
}
