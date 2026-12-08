import type { ReactNode } from "react";
import { DSAFooter, DSANavbar } from "@/shared/components";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default function PublicTestsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className={styles.header}><DSANavbar /></header>
      <main className={styles.main}><div className={styles.container}>{children}</div></main>
      <footer className={styles.footer}><DSAFooter /></footer>
    </>
  );
}
