import styles from "./toggle.module.css";

type ToggleProps = { id: string; label: string; checked: boolean; disabled?: boolean; onCheckedChange: (checked: boolean) => void };

export default function Toggle({ id, label, checked, disabled = false, onCheckedChange }: ToggleProps) {
  return (
    <label className={styles.toggle} htmlFor={id}>
      <span className={styles.label}>{label}</span>
      <span className={styles.control}>
        <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={event => onCheckedChange(event.target.checked)} />
        <span className={styles.track} aria-hidden="true"><span className={styles.thumb} /></span>
      </span>
      <span className={styles.state} aria-hidden="true">{checked ? "Activo" : "Inactivo"}</span>
    </label>
  );
}
