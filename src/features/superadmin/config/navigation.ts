import { ClipboardList, FlaskConical, LayoutDashboard, Users } from "lucide-react";
import type { SuperadminNavigationItem } from "../types/navigation";

export const superadminNavigation: SuperadminNavigationItem[] = [
  { label: "Dashboard", href: "/superadmin", icon: LayoutDashboard },
  { label: "Pruebas", href: "/superadmin/pruebas", icon: FlaskConical },
  { label: "Reportes", href: "/superadmin/reportes", icon: ClipboardList },
  { label: "Usuarios", href: "/superadmin/usuarios", icon: Users },
];
