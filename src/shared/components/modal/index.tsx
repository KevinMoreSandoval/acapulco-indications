"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./modal.module.css";

export default function Modal({ title, description, children, onClose, busy = false, size = "default" }: { title: string; description?: string; children: ReactNode; onClose: () => void; busy?: boolean; size?: "default" | "wide" | "extraWide" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = `${titleId}-description`;
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = previous; };
  }, []);
  return (
    <dialog ref={ref} className={`${styles.dialog} ${size === "default" ? "" : styles[size]}`} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} aria-busy={busy}
      onCancel={event => event.preventDefault()}>
      <header className={styles.header}>
        <div className={styles.heading}><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
        <button type="button" aria-label="Cerrar ventana" disabled={busy} onClick={onClose}><X size={20} /></button>
      </header>
      {children}
    </dialog>
  );
}
