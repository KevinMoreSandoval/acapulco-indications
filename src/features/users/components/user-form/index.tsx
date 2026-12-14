"use client";

import { useRef, useState, type FormEvent } from "react";
import { Save, Shield, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { DSAEmptyState, DSAFormField, DSASelectField } from "@/shared/components";
import Modal from "@/shared/components/modal";
import { saveUser } from "../../actions";
import { validateUser } from "../../utils/validate-user";
import type { ManagedUser, UserFormValues, UserRole } from "../../types/user";
import styles from "../users-screen/users-screen.module.css";

export default function UserForm({ user, roles, currentEmail, onClose, onSaved }: {
  user: ManagedUser | null; roles: UserRole[]; currentEmail: string; onClose: () => void; onSaved: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<UserFormValues>({ firstName: user?.firstName ?? "", lastName: user?.lastName ?? "", email: user?.email ?? "", roleIds: user?.roles.map(role => role.id) ?? [] });
  const [errors, setErrors] = useState<ReturnType<typeof validateUser>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const lock = useRef(false);
  const self = user?.email.toLowerCase() === currentEmail.toLowerCase();
  const selectedRoleId = self
    ? roles.find(role => role.name === "SUPER_ADMIN" && values.roleIds.includes(role.id))?.id ?? values.roleIds[0] ?? ""
    : values.roleIds[0] ?? "";
  function change<K extends keyof UserFormValues>(key: K, value: UserFormValues[K]) {
    setValues(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: undefined }));
    setNotice("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || saved) return;
    const nextErrors = validateUser(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    lock.current = true; setBusy(true); setNotice("");
    try {
      const result = await saveUser(user?.id ?? null, values);
      if (!result.success) { setNotice(result.error); if (result.expired) router.replace("/login"); }
      else {
        setSaved(true);
        onSaved();
      }
    } catch { setNotice("No se pudo guardar el usuario. Intenta nuevamente."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <Modal title={user ? "Editar usuario" : "Registrar nuevo usuario"}
    description={user ? "Actualiza los datos y el acceso de esta cuenta." : "El usuario recibirá un correo con un botón para crear su contraseña. El correo indicará la vigencia del enlace."}
    onClose={onClose} busy={busy} size="wide">
    <form className={styles.form} onSubmit={submit} noValidate>
      <fieldset className={styles.fields} disabled={busy || saved}>
        <div className={styles.nameFields}>
          <DSAFormField id="user-first-name" label="Nombres" placeholder="Ej. Juan Carlos" autoComplete="given-name" value={values.firstName} maxLength={255} required error={errors.firstName} onChange={event => change("firstName", event.target.value)} />
          <DSAFormField id="user-last-name" label="Apellidos" placeholder="Ej. Vargas Pérez" autoComplete="family-name" value={values.lastName} maxLength={255} required error={errors.lastName} onChange={event => change("lastName", event.target.value)} />
        </div>
        <DSAFormField id="user-email" label="Correo electrónico" placeholder="Ej. usuario@correo.com" type="email" autoComplete="off" value={values.email} maxLength={150} required error={errors.email} onChange={event => change("email", event.target.value)} />
        {roles.length ? <DSASelectField id="user-role" label="Rol" placeholder="Sin rol asignado" value={selectedRoleId} disabled={self || busy || saved}
          options={roles.map(role => ({ value: role.id, label: role.name === "SUPER_ADMIN" ? "Superadmin" : role.name === "ADMIN" ? "Administrador de laboratorio" : role.name }))}
          onValueChange={roleId => {
            const selectedRole = roles.find(role => role.id === roleId);
            change("roleIds", selectedRole ? [selectedRole.id] : []);
          }} /> : <DSAEmptyState compact icon={<Shield size={24} />} title="No hay roles disponibles" description="La cuenta puede guardarse sin roles asignados." />}
        {values.roleIds.length > 1 && !self && <p className={styles.help}>Esta cuenta tiene varios roles. Se conservarán si no cambias la selección; elegir otro rol reemplazará los actuales.</p>}
        {self && <p className={styles.help}>Tu cuenta debe conservar el rol de superadmin.</p>}
      </fieldset>
      {notice && <p className={styles.error} role="alert">{notice}</p>}
      {saved && <p className={styles.success} role="status">{user ? "Usuario actualizado correctamente." : "Usuario creado. Se envió la invitación a su correo para que establezca su contraseña."}</p>}
      <footer className={styles.userFormFooter}>
        <button className={styles.secondary} type="button" disabled={busy} onClick={onClose}><X size={19} aria-hidden="true" />Cancelar</button>
        <button className={styles.primary} type="submit" disabled={busy || saved || Object.keys(validateUser(values)).length > 0}><Save size={19} aria-hidden="true" />{saved ? "Guardado" : busy ? "Guardando…" : "Guardar usuario"}</button>
      </footer>
    </form>
  </Modal>;
}
