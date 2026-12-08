"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import styles from "./copy-button.module.css";

export default function CopyButton({ value }: { value: string }) {
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  async function copy() {
    try { await navigator.clipboard.writeText(value); setStatus("Copiado"); }
    catch { setStatus("No se pudo copiar"); }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 2500);
  }
  return <span className={styles.wrapper}><button type="button" onClick={copy} aria-label={`Copiar ${value}`} title={status || "Copiar correo"}>
    {status === "Copiado" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
  </button><span className={styles.status} role="status">{status}</span></span>;
}
