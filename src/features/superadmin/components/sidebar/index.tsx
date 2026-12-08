"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { SessionProfile } from "@/features/auth/types/session";
import SidebarProfile from "../sidebar-profile";
import { superadminNavigation } from "../../config/navigation";
import styles from "./sidebar.module.css";

type SuperadminSidebarProps = {
  profile: SessionProfile;
  collapsed?: boolean;
  onNavigate?: () => void;
};

export default function SuperadminSidebar({ profile, collapsed = false, onNavigate }: SuperadminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ""}`} aria-label="Panel de superadmin">
      <div className={styles.brandRow}>
        <Link className={styles.brand} href="/superadmin" aria-label="ADARK Solutions — Dashboard" title={collapsed ? "ADARK Solutions" : undefined} onClick={onNavigate}>
          <span className={styles.brandMark}>
            <Image
              className={styles.brandLogo}
              src="/assets/img/isotipo-dark.png"
              alt=""
              width={1183}
              height={887}
              sizes="59px"
            />
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>ADARK Solutions</span>
            <small>Centro salud acapulco</small>
          </span>
        </Link>
      </div>
      <div className={styles.body}>
        <nav className={styles.navigation} aria-label="Navegación de superadmin">
          <p className={styles.label}>Panel de control</p>
          <ul>
            {superadminNavigation.map(({ label, href, icon: Icon }) => {
              const active = pathname === href || (href !== "/superadmin" && pathname.startsWith(`${href}/`));
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`${styles.link} ${active ? styles.active : ""}`}
                    aria-current={active ? "page" : undefined}
                    aria-label={label}
                    title={collapsed ? label : undefined}
                    onClick={onNavigate}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span className={styles.linkText}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      <footer className={styles.footer}><SidebarProfile profile={profile} collapsed={collapsed} /></footer>
    </aside>
  );
}
