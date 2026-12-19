import { Clock3, MapPin, TestTubeDiagonal } from "lucide-react";
import styles from "./service-location.module.css";
import OpeningStatusBadge from "./opening-status-badge";
import { isServiceOpen } from "./opening-status";

export default function OpeningHours() {
  return (
    <div className={styles.card}>
      <div className={styles.cardHeading}>
        <span className={styles.locationIcon}><MapPin size={24} aria-hidden="true" /></span>
        <div className={styles.establishmentInfo}>
          <h3>Centro de Salud Acapulco</h3>
          <p>Laboratorio clínico · Mz. B, Lt. 26</p>
        </div>
        <OpeningStatusBadge initialOpen={isServiceOpen(new Date())} />
        <div className={styles.serviceDays}>
          <span>Días de atención</span>
          <strong className={styles.serviceDay}>De lunes a sábado</strong>
        </div>
      </div>
      <dl className={styles.schedule}>
        <div className={styles.scheduleRow}>
          <dt><TestTubeDiagonal size={18} aria-hidden="true" />Toma de muestras</dt>
          <dd><time dateTime="07:30">7:30 a. m.</time> – <time dateTime="08:40">8:40 a. m.</time></dd>
        </div>
        <div className={styles.scheduleRow}>
          <dt><Clock3 size={18} aria-hidden="true" />Horario de atención</dt>
          <dd><time dateTime="07:30">7:30 a. m.</time> – <time dateTime="19:00">7:00 p. m.</time></dd>
        </div>
      </dl>
    </div>
  );
}
