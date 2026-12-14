import { BookOpenText, FlaskConical, LayoutDashboard } from "lucide-react";

export const laboratoryNavigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Pruebas", href: "/admin/pruebas", icon: FlaskConical },
  { label: "Consultar indicaciones", href: "/test-indications", icon: BookOpenText, openInNewTab: true },
];
