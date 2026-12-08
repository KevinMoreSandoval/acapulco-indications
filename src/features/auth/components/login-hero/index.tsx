import Image from "next/image";
import styles from "./login-hero.module.css";

type LoginHeroProps = {
  imageSrc?: string;
};

export default function LoginHero({ imageSrc }: LoginHeroProps) {
  return (
    <aside className={styles.hero} aria-labelledby="login-hero-title">
      {imageSrc && (
        <Image
          className={styles.image}
          src={imageSrc}
          alt=""
          fill
          sizes="(max-width: 760px) 100vw, 50vw"
        />
      )}
      <div className={styles.overlay} />
      <div className={styles.content}>
        <h2 id="login-hero-title">Portal de laboratorio clínico</h2>
        <p>Acceso restringido al equipo. Inicia sesión con tu cuenta institucional.</p>
      </div>
    </aside>
  );
}
