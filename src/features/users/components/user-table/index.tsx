"use client";

import { CircleCheck, CircleX, Mail, MoreHorizontal, Pencil, Shield, Trash2 } from "lucide-react";
import CopyButton from "@/shared/components/copy-button";
import type { ManagedUser } from "../../types/user";
import styles from "../users-screen/users-screen.module.css";

const dateFormat = new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Lima" });
const roleLabel = (name: string) => name === "SUPER_ADMIN" ? "SUPERADMIN" : name === "ADMIN" ? "ADMINISTRADOR" : name;

type UserTableProps = { users: ManagedUser[]; currentEmail: string; canEdit: boolean; canDelete: boolean; canInvite: boolean; pending: boolean;
  onEdit: (user: ManagedUser) => void; onDelete: (user: ManagedUser) => void; onInvite: (user: ManagedUser) => void };

export default function UserTable({ users, currentEmail, canEdit, canDelete, canInvite, pending, onEdit, onDelete, onInvite }: UserTableProps) {
  return (
    <div className={styles.tableScroll} role="region" aria-label="Listado de usuarios" tabIndex={0}>
      <table className={styles.table}>
        <caption className={styles.srOnly}>Cuentas internas de la plataforma</caption>
        <thead><tr><th scope="col">Nombre completo</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Estado</th><th scope="col">Creado en</th><th scope="col" className={styles.actionsHeading}>Acciones</th></tr></thead>
        <tbody>{users.map(user => {
          const self = user.email.toLowerCase() === currentEmail.toLowerCase();
          return <tr key={user.id}>
            <th scope="row">{[user.firstName, user.lastName].filter(Boolean).join(" ") || "Sin nombre registrado"}{self && <span className={styles.you}>Tú</span>}</th>
            <td><div className={styles.email}>{user.email}<CopyButton value={user.email} /></div></td>
            <td><div className={styles.roles}>{user.roles.length ? user.roles.map(role => <span className={styles.role} key={role.id}><Shield size={14} aria-hidden="true" />{roleLabel(role.name)}</span>) : <span className={styles.muted}>Sin rol asignado</span>}</div></td>
            <td><span className={`${styles.status} ${user.active ? styles.active : styles.inactive}`}>
              {user.active ? <CircleCheck size={15} aria-hidden="true" /> : <CircleX size={15} aria-hidden="true" />}{user.active ? "Activo" : "Inactivo"}</span>
              {user.invitationPending && <p className={styles.muted}>Contraseña pendiente</p>}</td>
            <td><time dateTime={user.createdAt}>{dateFormat.format(new Date(user.createdAt))}</time></td>
            <td><div className={styles.rowActions}>
              {canInvite && user.invitationPending && <button className={styles.iconButton} type="button" aria-label={`Reenviar invitación a ${user.email}`} title="Reenviar invitación" disabled={pending} onClick={() => onInvite(user)}><Mail size={18} /></button>}
              {canEdit && <button className={styles.iconButton} type="button" aria-label={`Editar a ${user.email}`} title="Editar usuario" disabled={pending} onClick={() => onEdit(user)}><Pencil size={18} /></button>}
              {canDelete && !self && <details className={styles.menu}>
                <summary aria-label={`Más acciones de ${user.email}`}><MoreHorizontal size={20} aria-hidden="true" /></summary>
                <div className={styles.menuItems}><button type="button" disabled={pending} onClick={event => { event.currentTarget.closest("details")?.removeAttribute("open"); onDelete(user); }}><Trash2 size={16} />Eliminar usuario</button></div>
              </details>}
              {!canEdit && (!canDelete || self) && <span className={styles.muted}>—</span>}
            </div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  );
}
