import Link from "next/link";
import { FileSearch } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";

export default function NotFoundPage() {
  return (
    <main>
      <DSAEmptyState headingAs="h1" icon={<FileSearch size={28} />} title="Página no encontrada"
        description="La página que buscas no existe o ya no está disponible."
        action={<Link href="/test-indications">Consultar pruebas de laboratorio</Link>} />
    </main>
  );
}
