"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, SearchX, Users } from "lucide-react";
import { DSAEmptyState } from "@/shared/components";
import type { ManagedUser, UserFilters, UserRole, UsersPage } from "../../types/user";
import UsersToolbar from "../users-toolbar";
import UserTable from "../user-table";
import UserForm from "../user-form";
import DeleteUserDialog from "../delete-user-dialog";
import styles from "./users-screen.module.css";
import { resendInvitation } from "../../actions";

type UsersScreenProps = { users: UsersPage; roles: UserRole[]; currentEmail: string; permissions: string[]; filters: UserFilters };

export default function UsersScreen({ users, roles, currentEmail, permissions, filters }: UsersScreenProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<ManagedUser | null | undefined>();
  const [deleting, setDeleting] = useState<ManagedUser | null>(null);
  const [notice, setNotice] = useState("");
  const [invitationError, setInvitationError] = useState("");
  const canManageRoles = permissions.includes("USER_ROLES_MANAGE");
  const canCreate = permissions.includes("USERS_CREATE") && canManageRoles && permissions.includes("ROLES_READ");
  const canEdit = permissions.includes("USERS_UPDATE") && canManageRoles && permissions.includes("ROLES_READ");
  const canDelete = permissions.includes("USERS_DELETE") && canManageRoles;
  const hasFilters = Boolean(filters.search || filters.roleId || filters.active);
  function updateFilters(change: Partial<UserFilters>) {
    const values = { ...filters, ...change };
    const query = new URLSearchParams();
    if (values.search) query.set("search", values.search);
    if (values.active) query.set("active", values.active);
    if (values.roleId) query.set("roleId", values.roleId);
    if (values.page) query.set("page", String(values.page));
    startTransition(() => router.replace(`/superadmin/usuarios${query.size ? `?${query}` : ""}`, { scroll: false }));
  }
  function saved(message: string) { setNotice(message); router.refresh(); }
  function invite(user: ManagedUser) {
    setNotice(""); setInvitationError("");
    startTransition(async () => {
      try {
        const result = await resendInvitation(user.id);
        if (result.success) saved(`Invitación reenviada a ${user.email}. El enlace anterior ya no es válido.`);
        else { setInvitationError(result.error); if (result.expired) router.replace("/login"); }
      } catch { setInvitationError("No se pudo reenviar la invitación. Intenta nuevamente."); }
    });
  }
  const first = users.totalElements ? users.page * users.size + 1 : 0;
  const last = Math.min((users.page + 1) * users.size, users.totalElements);
  return <section className={styles.screen} aria-labelledby="users-title" aria-busy={pending}>
    <header className={styles.heading}><h1 id="users-title">Gestión de Usuarios</h1><p>Crea, edita y elimina las cuentas internas de la plataforma.</p></header>
    <UsersToolbar key={filters.search} filters={filters} roles={roles} canCreate={canCreate} pending={pending} onFiltersChange={updateFilters} onCreate={() => { setNotice(""); setEditing(null); }} />
    {notice && <p className={styles.success} role="status">{notice}</p>}
    {invitationError && <p className={styles.error} role="alert">{invitationError}</p>}
    {pending && <p className={styles.muted} role="status">Actualizando usuarios…</p>}
    {users.content.length ? <UserTable users={users.content} currentEmail={currentEmail} canEdit={canEdit} canDelete={canDelete} canInvite={permissions.includes("USERS_CREATE") && canManageRoles} pending={pending} onEdit={user => { setNotice(""); setEditing(user); }} onDelete={setDeleting} onInvite={invite} />
      : <div className={styles.emptyPanel}><DSAEmptyState icon={hasFilters ? <SearchX size={28} /> : <Users size={28} />}
        title={hasFilters ? "No encontramos usuarios" : "Todavía no hay usuarios"}
        description={hasFilters ? "Cambia la búsqueda o los filtros para ver otros resultados." : "Crea una cuenta para empezar a gestionar el acceso a la plataforma."}
        action={hasFilters ? <button type="button" onClick={() => updateFilters({ search: "", active: "", roleId: "", page: 0 })}>Limpiar filtros</button> : canCreate ? <button type="button" onClick={() => setEditing(null)}>Nuevo usuario</button> : undefined} /></div>}
    <footer className={styles.pagination}>
      <p>{users.totalElements} {users.totalElements === 1 ? "registro en total" : "registros en total"}</p>
      <div><span>Mostrando {first}–{last} de {users.totalElements}</span>
        {users.totalPages > 1 && <><button type="button" className={styles.iconButton} aria-label="Página anterior" disabled={pending || users.page === 0} onClick={() => updateFilters({ page: users.page - 1 })}><ChevronLeft size={20} /></button><button type="button" className={styles.iconButton} aria-label="Página siguiente" disabled={pending || users.page >= users.totalPages - 1} onClick={() => updateFilters({ page: users.page + 1 })}><ChevronRight size={20} /></button></>}
      </div>
    </footer>
    {editing !== undefined && <UserForm key={editing?.id ?? "new"} user={editing} roles={roles} currentEmail={currentEmail} onClose={() => setEditing(undefined)} onSaved={() => saved(editing ? "Usuario actualizado correctamente." : "Usuario creado e invitación enviada por correo.")} />}
    {deleting && <DeleteUserDialog user={deleting} onClose={() => setDeleting(null)} onDeleted={() => saved("Usuario eliminado correctamente.")} />}
  </section>;
}
