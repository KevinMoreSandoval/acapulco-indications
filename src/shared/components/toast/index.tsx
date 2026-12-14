"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import styles from "./toast.module.css";

export type ToastAction = "create" | "update" | "delete" | "order" | "publish" | "error";
export type ToastNotice = { id: number; action: ToastAction; title: string; message: string };

export function useToast() {
  const [notice, setNotice] = useState<ToastNotice | null>(null);
  const sequence = useRef(0);
  const notify = useCallback((action: ToastAction, title: string, message: string) => {
    setNotice({ id: ++sequence.current, action, title, message });
  }, []);
  const dismiss = useCallback(() => setNotice(null), []);
  return { notice, notify, dismiss };
}

export default function DSAToast({ notice, onDismiss }: { notice: ToastNotice | null; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const dismiss = useRef(onDismiss);

  useEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);

  useEffect(() => {
    const element = ref.current;
    if (!notice || !element) return;
    if (!element.matches(":popover-open")) element.showPopover();
    const timer = window.setTimeout(() => dismiss.current(), 5000);
    return () => {
      window.clearTimeout(timer);
      if (element.matches(":popover-open")) element.hidePopover();
    };
  }, [notice]);

  if (!notice) return null;

  const Icon = notice.action === "error" || notice.action === "delete" ? XCircle : CheckCircle2;

  return <div ref={ref} popover="manual" className={`${styles.toast} ${styles[notice.action]}`}
    data-toast-notice role={notice.action === "error" ? "alert" : "status"}
    aria-live={notice.action === "error" ? "assertive" : "polite"} aria-atomic="true">
    <span className={styles.icon}><Icon size={20} aria-hidden="true" /></span>
    <span className={styles.content}><strong>{notice.title}</strong><span>{notice.message}</span></span>
    <button type="button" aria-label="Cerrar notificación" onClick={onDismiss}><X size={18} /></button>
  </div>;
}
