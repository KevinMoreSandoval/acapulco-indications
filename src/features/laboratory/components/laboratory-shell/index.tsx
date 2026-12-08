"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeft, X } from "lucide-react";
import type { SessionProfile } from "@/features/auth/types/session";
import SidebarProfile from "@/shared/components/sidebar-profile";
import { laboratoryNavigation } from "../../config/navigation";
import styles from "./laboratory-shell.module.css";

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
}

function LaboratorySidebar({ profile, collapsed = false, onNavigate }: {
  profile: SessionProfile; collapsed?: boolean; onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ""}`} aria-label="Panel de laboratorio">
      <Link className={styles.brand} href="/admin" aria-label="Centro de Salud Acapulco" title={collapsed ? "Centro de Salud Acapulco" : undefined} onClick={onNavigate}>
        <span className={styles.brandCompact} aria-hidden="true">CSA</span>
        <span className={styles.brandText}>
          <span className={styles.brandEyebrow}>Centro de Salud</span>
          <strong>Acapulco</strong>
        </span>
      </Link>
      <nav className={styles.navigation} aria-label="Navegación de laboratorio">
        <p className={styles.label}>Laboratorio</p>
        <ul>
          {laboratoryNavigation.map(({ label, href, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className={`${styles.link} ${isActive(pathname, href) ? styles.active : ""}`}
                aria-current={isActive(pathname, href) ? "page" : undefined} aria-label={label}
                title={collapsed ? label : undefined} onClick={onNavigate}>
                <Icon size={20} aria-hidden="true" /><span className={styles.linkText}>{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <footer className={styles.footer}>
        <SidebarProfile profile={profile} collapsed={collapsed} fallbackName="Laboratorio" />
      </footer>
    </aside>
  );
}

export default function LaboratoryShell({ children, profile }: { children: ReactNode; profile: SessionProfile }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const currentModule = laboratoryNavigation.find(item => isActive(pathname, item.href));

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktopQuery.matches) drawerRef.current?.close();
    };
    desktopQuery.addEventListener("change", closeOnDesktop);
    closeOnDesktop();
    return () => {
      document.body.style.overflow = previousOverflow;
      desktopQuery.removeEventListener("change", closeOnDesktop);
    };
  }, [mobileOpen]);

  return (
    <div className={`${styles.shell} ${collapsed ? styles.collapsed : ""}`}>
      <a className={styles.skipLink} href="#laboratory-content">Ir al contenido</a>
      <div id="laboratory-desktop-sidebar" className={styles.desktopSidebar}>
        <LaboratorySidebar profile={profile} collapsed={collapsed} />
      </div>
      <dialog ref={drawerRef} id="laboratory-mobile-sidebar" className={styles.drawer} aria-label="Navegación de laboratorio"
        onClose={() => setMobileOpen(false)} onClick={event => {
          if (event.target === event.currentTarget) drawerRef.current?.close();
        }}>
        <div className={styles.drawerContent}>
          <button type="button" className={styles.closeDrawer} aria-label="Cerrar menú" onClick={() => drawerRef.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
          <LaboratorySidebar profile={profile} onNavigate={() => drawerRef.current?.close()} />
        </div>
      </dialog>
      <div className={styles.workspace}>
        <header className={styles.header}>
          <button className={`${styles.toggle} ${styles.desktopToggle}`} type="button"
            aria-label={collapsed ? "Expandir sidebar" : "Retraer sidebar"} aria-expanded={!collapsed}
            aria-controls="laboratory-desktop-sidebar" onClick={() => setCollapsed(previous => !previous)}>
            <PanelLeft size={20} aria-hidden="true" />
          </button>
          <button className={`${styles.toggle} ${styles.mobileToggle}`} type="button" aria-label="Abrir menú"
            aria-expanded={mobileOpen} aria-controls="laboratory-mobile-sidebar" onClick={() => {
              drawerRef.current?.showModal();
              setMobileOpen(true);
            }}>
            <PanelLeft size={20} aria-hidden="true" />
          </button>
          <nav className={styles.location} aria-label="Módulo actual">
            <span aria-current="page">{currentModule?.label ?? "Laboratorio"}</span>
          </nav>
        </header>
        <main id="laboratory-content" className={styles.content} tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
