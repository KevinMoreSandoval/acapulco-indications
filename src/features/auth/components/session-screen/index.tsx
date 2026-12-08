import Link from "next/link";
import type { AuthenticatedUser } from "../../types/session";
import LogoutButton from "../logout-button";
import styles from "./session-screen.module.css";

export default function SessionScreen({ user, title }: { user: AuthenticatedUser; title: string }) {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="session-title">
        <p className={styles.brand}>Centro de Salud Acapulco</p>
        <h1 id="session-title">{title}</h1>
        <p role="status">Has iniciado sesión correctamente.</p>
        <p>{user.email}</p>
        <div className={styles.actions}>
          <Link href="/test-indications">Consultar indicaciones</Link>
          <LogoutButton />
        </div>
      </section>
    </main>
  );
}
