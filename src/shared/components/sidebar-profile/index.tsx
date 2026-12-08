"use client";

import { useId, useRef } from "react";
import type { SessionProfile } from "@/features/auth/types/session";
import LogoutButton from "@/features/auth/components/logout-button";
import { ChevronRight, LogOut } from "lucide-react";
import Avatar from "@/shared/components/avatar";
import styles from "./sidebar-profile.module.css";

export default function SidebarProfile({ profile, collapsed = false, theme, fallbackName = "Mi cuenta" }: { profile: SessionProfile; collapsed?: boolean; theme?: "superadmin"; fallbackName?: string }) {
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim() || fallbackName;
  return (
    <>
    <button
      data-theme={theme}
      type="button"
      className={`${styles.profile} ${collapsed ? styles.collapsed : ""}`}
      aria-label={`Opciones de sesión de ${name}`}
      title={collapsed ? `${name}\n${profile.email}` : undefined}
      popoverTarget={popoverId}
      onClick={event => {
        const panel = popoverRef.current;
        if (!panel) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const width = Math.min(220, window.innerWidth - 24);
        const fitsBeside = bounds.right + 12 + width <= window.innerWidth - 12;
        panel.style.left = `${fitsBeside ? bounds.right + 12 : Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12))}px`;
        panel.style.bottom = `${Math.max(12, window.innerHeight - (fitsBeside ? bounds.bottom : bounds.top - 8))}px`;
      }}
    >
      <Avatar name={name} imageUrl={profile.profileImageUrl} />
      <span className={styles.details}>
        <span className={styles.name} title={name}>{name}</span>
        <span className={styles.email} title={profile.email}>{profile.email}</span>
      </span>
      <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />
    </button>
    <div ref={popoverRef} id={popoverId} popover="auto" className={styles.popover} data-theme={theme} aria-label="Opciones de sesión">
      <LogOut className={styles.logoutIcon} size={18} aria-hidden="true" />
      <LogoutButton />
    </div>
    </>
  );
}

