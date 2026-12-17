import LocationMap from "./location-map";
import OpeningHours from "./opening-hours";
import styles from "./service-location.module.css";

export default function ServiceLocation() {
  return (
    <section className={styles.section} aria-labelledby="service-location-title">
      <div className={styles.container}>
        <div className={styles.information}>
          <h2 id="service-location-title">Planifica tu visita al laboratorio</h2>
          <p className={styles.intro}>Consulta nuestros horarios y encuentra cómo llegar para tu toma de muestras.</p>
          <OpeningHours />
        </div>
        <LocationMap />
      </div>
    </section>
  );
}
