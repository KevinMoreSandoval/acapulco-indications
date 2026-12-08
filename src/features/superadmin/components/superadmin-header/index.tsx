"use client";

import { PanelLeft } from "lucide-react";
import { usePathname } from "next/navigation";
import { superadminNavigation } from "../../config/navigation";
import styles from "./superadmin-header.module.css";

type SuperadminHeaderProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleSidebar: () => void;
  onOpenMenu: () => void;
};

export default function SuperadminHeader({ collapsed, mobileOpen, onToggleSidebar, onOpenMenu }: SuperadminHeaderProps) {
  const pathname = usePathname();
  const currentModule = superadminNavigation
    .filter(item => pathname === item.href || (item.href !== "/superadmin" && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <header className={styles.header}>
      <button className={`${styles.sidebarToggle} ${styles.desktopToggle}`} type="button"
        aria-label={collapsed ? "Expandir sidebar" : "Retraer sidebar"} aria-expanded={!collapsed}
        aria-controls="desktop-sidebar" onClick={onToggleSidebar}>
        <PanelLeft size={20} aria-hidden="true" />
      </button>
      <button className={`${styles.sidebarToggle} ${styles.mobileToggle}`} type="button"
        aria-label="Abrir menú" aria-expanded={mobileOpen} aria-controls="mobile-sidebar" onClick={onOpenMenu}>
        <PanelLeft size={20} aria-hidden="true" />
      </button>
      <nav className={styles.location} aria-label="Módulo actual">
        <span className={styles.module} aria-current="page">{currentModule?.label ?? "Superadmin"}</span>
      </nav>
    </header>
  );
}
