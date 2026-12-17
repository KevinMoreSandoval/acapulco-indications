"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./service-location.module.css";

export default function LocationMap() {
  const panelRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      if (width < 200 || height < 200) return;

      setSize(previous => previous?.width === width && previous.height === height
        ? previous
        : { width, height });
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={panelRef} className={styles.mapPanel}>
      {size && <iframe
        key={`${size.width}x${size.height}`}
        className={styles.map}
        title="Ubicación del Centro de Salud Acapulco"
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3902.3107755882284!2d-77.1368201!3d-12.0221129!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x9105cc42b4f666f3%3A0xf63a8ebc9ab09d13!2sCentro%20de%20Salud%20Acapulco%20mz%20b%20lt%2026!5e0!3m2!1ses-419!2spe!4v1797519167106!5m2!1ses-419!2spe"
        width={size.width}
        height={size.height}
        allowFullScreen
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
      />}
    </div>
  );
}
