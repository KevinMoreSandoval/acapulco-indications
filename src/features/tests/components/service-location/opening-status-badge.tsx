"use client";

import { useEffect, useState } from "react";
import { IoTimeOutline } from "react-icons/io5";
import { isServiceOpen } from "./opening-status";
import styles from "./service-location.module.css";

export default function OpeningStatusBadge({ initialOpen }: { initialOpen: boolean }) {
  const [isOpen, setIsOpen] = useState(initialOpen);

  useEffect(() => {
    const update = () => setIsOpen(isServiceOpen(new Date()));
    const timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <span
      className={`${styles.statusBadge} ${isOpen ? styles.statusOpen : styles.statusClosed}`}
      role="status"
      title="Según el horario de atención de lunes a sábado, de 7:30 a. m. a 7:00 p. m. (hora de Perú)"
    >
      {isOpen ? <IoTimeOutline size={16} aria-hidden="true" /> : <span className={styles.statusDot} aria-hidden="true" />}
      {isOpen ? "Abierto" : "Cerrado"}
    </span>
  );
}
