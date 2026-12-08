"use client";

import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import Modal from "@/shared/components/modal";
import { deleteUser } from "../../actions";
import type { ManagedUser } from "../../types/user";
import styles from "../users-screen/users-screen.module.css";

export default function DeleteUserDialog({ user, onClose, onDeleted }: { user: ManagedUser; onClose: () => void; onDeleted: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function remove() {
    if (lock.current || deleted) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const result = await deleteUser(user.id);
      if (!result.success) { setError(result.error); if (result.expired) router.replace("/login"); }
      else { setDeleted(true); onDeleted(); }
    } catch { setError("No se pudo eliminar la cuenta. Intenta nuevamente."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <Modal title="Eliminar usuario" onClose={onClose} busy={busy}>
    {deleted ? <p className={styles.success} role="status">Usuario eliminado correctamente.</p>
      : <div className={styles.deleteMessage}><Trash2 size={32} aria-hidden="true" /><p>Se eliminará la cuenta <strong>{user.email}</strong>, junto con su perfil y sus asignaciones de roles.</p><p>Esta acción no se puede deshacer. Su historial de auditoría se conservará.</p></div>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    {!deleted && <div className={styles.dialogActions}><button className={styles.danger} type="button" disabled={busy} onClick={remove}>{busy ? "Eliminando…" : "Eliminar usuario"}</button></div>}
  </Modal>;
}
