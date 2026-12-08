import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { requireUser } from "@/features/auth/services/session";
import { DSAEmptyState } from "@/shared/components";
import UsersScreen from "@/features/users/components/users-screen";
import { getUsersData } from "@/features/users/services/users";

export const metadata: Metadata = { title: "Usuarios | Centro de Salud Acapulco" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("SUPER_ADMIN");
  if (!user.permissions.includes("USERS_READ")) return <DSAEmptyState headingAs="h1" icon={<ShieldAlert size={28} />} title="Acceso restringido" description="Tu cuenta no tiene permiso para consultar usuarios." />;
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const page = Number(value("page"));
  const roleId = value("roleId");
  const filters = { search: value("search").slice(0, 150), active: ["true", "false"].includes(value("active")) ? value("active") : "",
    roleId: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleId) ? roleId : "",
    page: Number.isSafeInteger(page) && page >= 0 && page <= 2147483647 ? page : 0 };
  const data = await getUsersData(filters);
  return <UsersScreen {...data} filters={filters} />;
}
