import type { ReactNode } from "react";
import { requireUser } from "@/features/auth/services/session";
import { SuperadminShell } from "@/features/superadmin/components";

export default async function SuperadminLayout({ children }: { children: ReactNode }) {
  const { email, firstName, lastName, profileImageUrl } = await requireUser("SUPER_ADMIN");
  return <SuperadminShell profile={{ email, firstName, lastName, profileImageUrl }}>{children}</SuperadminShell>;
}
