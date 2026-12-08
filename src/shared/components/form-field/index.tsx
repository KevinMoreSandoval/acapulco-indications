import type { ComponentPropsWithoutRef, ReactNode } from "react";
import styles from "./form-field.module.css";

type FormFieldProps = Omit<ComponentPropsWithoutRef<"input">, "children" | "className"> & {
  id: string;
  label: string;
  error?: string;
  trailingAction?: ReactNode;
};

export default function FormField({
  id, label, error, required, trailingAction,
  "aria-describedby": describedBy, ...inputProps
}: FormFieldProps) {
  const description = [describedBy, error ? `${id}-error` : undefined]
    .filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {required && <span className={styles.required} aria-hidden="true">*</span>}
      </label>
      <div className={styles.control} data-invalid={Boolean(error)}>
        <input
          {...inputProps}
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={description}
          className={styles.input}
        />
        {trailingAction}
      </div>
      {error && <p className={styles.error} id={`${id}-error`}>{error}</p>}
    </div>
  );
}
