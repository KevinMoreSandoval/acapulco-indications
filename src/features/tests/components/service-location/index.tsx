import LocationMap from "./location-map";
import OpeningHours from "./opening-hours";
import styles from "./service-location.module.css";

export default function ServiceLocation() {
  return (
    <section className={styles.section} aria-label="Horarios y ubicación del laboratorio">
      <div className={styles.container}>
        <div className={styles.information}>
          <OpeningHours />
        </div>
        <LocationMap />
      </div>
    </section>
  );
}
