import Link from "next/link";
import { FileSearch } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";

export default function AnalysisNotFound() {
  return (
    <DSAEmptyState headingAs="h1" icon={<FileSearch size={28} />} title="Prueba no disponible"
      description="Esta prueba no existe o no está publicada."
      action={<Link href="/test-indications">Volver a las pruebas</Link>} />
  );
}
