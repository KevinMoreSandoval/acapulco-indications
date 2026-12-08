"use client";

import { useRef, useState } from "react";
import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import styles from "./select-field.module.css";

type SelectFieldProps = {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
};

const EMPTY_VALUE = "__empty_selection__";

export default function SelectField({ id, label, options, placeholder, value, onValueChange, disabled = false, ariaLabel }: SelectFieldProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [theme, setTheme] = useState<string | undefined>();
  const items = placeholder === undefined ? options : [{ value: EMPTY_VALUE, label: placeholder }, ...options];
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <Select.Root value={value || (placeholder !== undefined ? EMPTY_VALUE : "")} disabled={disabled}
        onValueChange={next => onValueChange(next === EMPTY_VALUE ? "" : next)}
        onOpenChange={open => {
          // Native dialogs are in the browser's top layer. Keep their menu inside it.
          if (open) {
            setContainer(triggerRef.current?.closest("dialog") ?? document.body);
            setTheme(triggerRef.current?.closest<HTMLElement>("[data-theme]")?.dataset.theme);
          }
        }}>
        <Select.Trigger ref={triggerRef} id={id} className={styles.trigger} aria-label={ariaLabel}>
          <span className={styles.value}><Select.Value placeholder={placeholder} /></span>
          <Select.Icon className={styles.chevron}><ChevronDown size={18} aria-hidden="true" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal container={container ?? undefined}>
          <Select.Content data-theme={theme} className={styles.content} position="popper" sideOffset={6} collisionPadding={12}>
            <Select.ScrollUpButton className={styles.scrollButton}><ChevronUp size={16} aria-hidden="true" /></Select.ScrollUpButton>
            <Select.Viewport className={styles.viewport}>
              {items.map(option => <Select.Item key={option.value} value={option.value} className={styles.item} textValue={option.label}>
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator className={styles.indicator}><Check size={17} aria-hidden="true" /></Select.ItemIndicator>
              </Select.Item>)}
            </Select.Viewport>
            <Select.ScrollDownButton className={styles.scrollButton}><ChevronDown size={16} aria-hidden="true" /></Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
