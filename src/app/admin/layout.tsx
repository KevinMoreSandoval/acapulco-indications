import type { ReactNode } from "react";
import { requireUser } from "@/features/auth/services/session";
import LaboratoryShell from "@/features/laboratory/components/laboratory-shell";

export default async function LaboratoryLayout({ children }: { children: ReactNode }) {
  const { email, firstName, lastName, profileImageUrl } = await requireUser("ADMIN");
  return <LaboratoryShell profile={{ email, firstName, lastName, profileImageUrl }}>{children}</LaboratoryShell>;
}
