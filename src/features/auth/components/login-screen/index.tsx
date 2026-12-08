import Image from "next/image";
import LoginForm from "../login-form";
import LoginHero from "../login-hero";
import styles from "./login-screen.module.css";

type LoginScreenProps = {
  imageSrc?: string;
};

export default function LoginScreen({ imageSrc }: LoginScreenProps) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <LoginHero imageSrc={imageSrc} />
        <section className={styles.panel} aria-labelledby="login-title">
          <div className={styles.content}>
            <div className={styles.brand}>
              <Image
                src="/assets/img/logo-gobrecallao.png"
                alt="Gobierno Regional del Callao"
                width={220}
                height={116}
                className={styles.logo}
              />
              <p>Centro de Salud Acapulco</p>
            </div>
            <header className={styles.heading}>
              <h1 id="login-title">Iniciar sesión</h1>
              <p>Ingresa tu correo y contraseña para continuar.</p>
            </header>
            <LoginForm />
          </div>
        </section>
      </div>
    </main>
  );
}
