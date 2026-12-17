import type { ReactNode } from "react";
import { DSAFooter, DSANavbar } from "@/shared/components";
import ServiceLocation from "@/features/tests/components/service-location";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default function PublicTestsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className={styles.header}><DSANavbar /></header>
      <ServiceLocation />
      <main className={styles.main}><div className={styles.container}>{children}</div></main>
      <footer className={styles.footer}><DSAFooter /></footer>
    </>
  );
}
