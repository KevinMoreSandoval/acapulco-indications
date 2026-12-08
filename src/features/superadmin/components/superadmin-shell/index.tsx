"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { SessionProfile } from "@/features/auth/types/session";
import SuperadminSidebar from "../sidebar";
import SuperadminHeader from "../superadmin-header";
import styles from "./superadmin-shell.module.css";

export default function SuperadminShell({ children, profile }: { children: ReactNode; profile: SessionProfile }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);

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

  function openDrawer() {
    drawerRef.current?.showModal();
    setMobileOpen(true);
  }

  return (
    <div data-theme="superadmin" className={`${styles.shell} ${collapsed ? styles.collapsed : ""}`}>
      <a className={styles.skipLink} href="#superadmin-content">Ir al contenido</a>
      <div id="desktop-sidebar" className={styles.desktopSidebar}>
        <SuperadminSidebar profile={profile} collapsed={collapsed} />
      </div>
      <dialog
        ref={drawerRef}
        id="mobile-sidebar"
        className={styles.drawer}
        aria-label="Navegación de superadmin"
        onClose={() => setMobileOpen(false)}
        onClick={event => {
          if (event.target === event.currentTarget) drawerRef.current?.close();
        }}
      >
        <div className={styles.drawerContent}>
          <button className={styles.closeDrawer} type="button" aria-label="Cerrar menú" onClick={() => drawerRef.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
          <SuperadminSidebar profile={profile} onNavigate={() => drawerRef.current?.close()} />
        </div>
      </dialog>
      <div className={styles.workspace}>
        <SuperadminHeader collapsed={collapsed} mobileOpen={mobileOpen}
          onToggleSidebar={() => setCollapsed(previous => !previous)} onOpenMenu={openDrawer} />
        <main id="superadmin-content" className={styles.content} tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
