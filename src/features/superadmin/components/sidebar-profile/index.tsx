"use client";

import type { SessionProfile } from "@/features/auth/types/session";
import SharedSidebarProfile from "@/shared/components/sidebar-profile";

export default function SidebarProfile({ profile, collapsed = false }: { profile: SessionProfile; collapsed?: boolean }) {
  return <SharedSidebarProfile profile={profile} collapsed={collapsed} theme="superadmin" fallbackName="Superadmin" />;
}
