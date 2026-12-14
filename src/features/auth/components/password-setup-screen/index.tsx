"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { CircleCheck, Eye, EyeOff, KeyRound } from "lucide-react";
import { DSAEmptyState, DSAFormField } from "@/shared/components";
import { completePasswordSetup } from "../../password-setup-actions";
import { validatePasswordSetup } from "../../utils/validate-password-setup";
import styles from "./password-setup-screen.module.css";

export default function PasswordSetupScreen() {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    setToken(/^[A-Za-z0-9_-]{43}$/.test(value) ? value : "");
    // Keep the invitation only in memory; do not persist it in storage or cookies.
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || saved || !token) return;
    const validation = validatePasswordSetup(password, confirmation);
    if (validation) { setError(validation); return; }
    lock.current = true; setPending(true); setError("");
    try {
      const result = await completePasswordSetup(token, password, confirmation);
      if (result.success) { setSaved(true); setPassword(""); setConfirmation(""); setToken(""); }
      else { setError(result.error); if (result.invalidLink) setToken(""); }
    } catch { setError("No se pudo conectar con el servicio. Intenta nuevamente."); }
    finally { lock.current = false; setPending(false); }
  }

  return <main className={styles.page}><section className={styles.card} aria-labelledby="password-setup-title" aria-busy={pending}>
    <Image src="/assets/img/logo-gobrecallao.png" alt="Gobierno Regional del Callao" width={180} height={95} className={styles.logo} priority />
    <p className={styles.brand}>Centro de Salud Acapulco</p>
    <h1 id="password-setup-title">{saved ? "Contraseña creada" : "Crea tu contraseña"}</h1>
    {token === null ? <p role="status">Preparando tu invitación…</p>
      : saved ? <div className={styles.success} role="status"><CircleCheck size={38} aria-hidden="true" /><p>Tu contraseña se guardó correctamente. Ya puedes ingresar con tu correo y tu nueva contraseña.</p><Link className={styles.primary} href="/login">Ir a iniciar sesión</Link></div>
      : !token ? <DSAEmptyState icon={<KeyRound size={28} />} headingAs="h2" title="Necesitas una invitación válida"
        description={error || "Abre el botón del correo de bienvenida. Si el enlace venció o ya se usó, solicita una nueva invitación al administrador."}
        action={<Link className={styles.link} href="/login">Volver a iniciar sesión</Link>} />
      : <><p className={styles.help}>Completa tu acceso al sistema. Solo necesitas elegir una contraseña y confirmarla.</p>
        <form onSubmit={submit} className={styles.form} noValidate>
          <fieldset disabled={pending} className={styles.fields}>
            <DSAFormField id="setup-password" label="Nueva contraseña" type={visible ? "text" : "password"} autoComplete="new-password" minLength={12} maxLength={128}
              aria-describedby="setup-password-help" required value={password} onChange={event => { setPassword(event.target.value); setError(""); }}
              trailingAction={<button className={styles.toggle} type="button" aria-label={visible ? "Ocultar contraseñas" : "Mostrar contraseñas"} aria-pressed={visible} onClick={() => setVisible(previous => !previous)}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button>} />
            <p id="setup-password-help" className={styles.help}>Entre 12 y 128 caracteres. Puedes usar una frase larga y fácil de recordar.</p>
            <DSAFormField id="setup-confirmation" label="Confirmar contraseña" type={visible ? "text" : "password"} autoComplete="new-password" maxLength={128} required
              value={confirmation} onChange={event => { setConfirmation(event.target.value); setError(""); }} />
          </fieldset>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <button className={styles.primary} type="submit" disabled={pending || !password || !confirmation}><KeyRound size={18} aria-hidden="true" />{pending ? "Guardando…" : "Guardar contraseña"}</button>
        </form></>}
  </section></main>;
}
