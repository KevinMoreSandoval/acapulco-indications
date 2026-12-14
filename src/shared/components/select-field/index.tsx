"use client";

import { useRef, useState, type ReactNode } from "react";
import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import styles from "./select-field.module.css";

type SelectOption = { value: string; label: string; content?: ReactNode };
type SelectFieldProps = {
  id: string;
  label: string;
  options: SelectOption[];
  placeholder?: string;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  size?: "default" | "compact";
  required?: boolean;
  error?: string;
};

const EMPTY_VALUE = "__empty_selection__";

export default function SelectField({ id, label, options, placeholder, value, onValueChange, disabled = false, ariaLabel, size = "default", required = false, error }: SelectFieldProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [theme, setTheme] = useState<string | undefined>();
  const items: SelectOption[] = placeholder === undefined ? options : [{ value: EMPTY_VALUE, label: placeholder }, ...options];
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}{required && <span className={styles.required} aria-hidden="true"> *</span>}</label>
      <Select.Root value={value || (placeholder !== undefined ? EMPTY_VALUE : "")} disabled={disabled} required={required}
        onValueChange={next => onValueChange(next === EMPTY_VALUE ? "" : next)}
        onOpenChange={open => {
          // Native dialogs are in the browser's top layer. Keep their menu inside it.
          if (open) {
            setContainer(triggerRef.current?.closest("dialog") ?? document.body);
            setTheme(triggerRef.current?.closest<HTMLElement>("[data-theme]")?.dataset.theme);
          }
        }}>
        <Select.Trigger ref={triggerRef} id={id} className={`${styles.trigger} ${size === "compact" ? styles.compact : ""}`} aria-label={ariaLabel}
          aria-required={required} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}>
          <span className={styles.value}><Select.Value placeholder={placeholder} /></span>
          <Select.Icon className={styles.chevron}><ChevronDown size={18} aria-hidden="true" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal container={container ?? undefined}>
          <Select.Content data-theme={theme} className={`${styles.content} ${size === "compact" ? styles.compactContent : ""}`} position="popper" sideOffset={size === "compact" ? 4 : 6} collisionPadding={12}>
            <Select.ScrollUpButton className={styles.scrollButton}><ChevronUp size={16} aria-hidden="true" /></Select.ScrollUpButton>
            <Select.Viewport className={styles.viewport}>
              {items.map(option => <Select.Item key={option.value} value={option.value} className={styles.item} textValue={option.label}>
                <Select.ItemText>{option.content ?? option.label}</Select.ItemText>
                <Select.ItemIndicator className={styles.indicator}><Check size={17} aria-hidden="true" /></Select.ItemIndicator>
              </Select.Item>)}
            </Select.Viewport>
            <Select.ScrollDownButton className={styles.scrollButton}><ChevronDown size={16} aria-hidden="true" /></Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
      {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    </div>
  );
}
