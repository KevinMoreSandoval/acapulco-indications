"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { calendarDays, parseDate, shiftDay, shiftMonth } from "./calendar";
import styles from "./date-picker.module.css";

const fullDate = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const monthDate = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" });
const weekDays = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

export default function DatePicker({ id, label, value, onValueChange, min, max, disabled = false }: {
  id: string; label: string; value: string; onValueChange: (value: string) => void; min?: string; max?: string; disabled?: boolean;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState("2000-01-01");
  const [focused, setFocused] = useState("");
  const [today, setToday] = useState("");
  const popupId = `${id}-calendar`, headingId = `${id}-month`;
  const selectable = (day: string) => day >= (min || "0001-01-01") && day <= (max || "9999-12-31");

  useEffect(() => {
    if (!open) return;
    const position = () => {
      if (!trigger.current || !popup.current) return;
      const rect = trigger.current.getBoundingClientRect(), panel = popup.current;
      panel.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - panel.offsetWidth - 12))}px`;
      const below = window.innerHeight - rect.bottom - 8;
      panel.style.top = `${Math.max(12, below >= panel.offsetHeight ? rect.bottom + 6 : rect.top - panel.offsetHeight - 6)}px`;
    };
    position();
    window.addEventListener("resize", position);
    document.addEventListener("scroll", position, true);
    return () => { window.removeEventListener("resize", position); document.removeEventListener("scroll", position, true); };
  }, [open, month]);

  function close() { popup.current?.hidePopover(); trigger.current?.focus(); }
  function show() {
    if (open) { close(); return; }
    const current = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Lima" }).format(new Date());
    const day = value || (min && current < min ? min : max && current > max ? max : current);
    setToday(current); setMonth(`${day.slice(0, 7)}-01`); setFocused(day);
    popup.current?.showPopover();
    requestAnimationFrame(() => popup.current?.querySelector<HTMLButtonElement>(`[data-date="${day}"]`)?.focus());
  }
  function select(day: string) { onValueChange(day); close(); }
  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    let next = day;
    if (event.key === "ArrowRight") next = shiftDay(day, 1);
    else if (event.key === "ArrowLeft") next = shiftDay(day, -1);
    else if (event.key === "ArrowDown") next = shiftDay(day, 7);
    else if (event.key === "ArrowUp") next = shiftDay(day, -7);
    else if (event.key === "Home") next = shiftDay(day, -((parseDate(day).getUTCDay() + 6) % 7));
    else if (event.key === "End") next = shiftDay(day, 6 - ((parseDate(day).getUTCDay() + 6) % 7));
    else if (event.key === "PageUp") next = shiftMonth(day, event.shiftKey ? -12 : -1);
    else if (event.key === "PageDown") next = shiftMonth(day, event.shiftKey ? 12 : 1);
    else return;
    event.preventDefault();
    if (!selectable(next)) return;
    setMonth(`${next.slice(0, 7)}-01`); setFocused(next);
    requestAnimationFrame(() => popup.current?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus());
  }
  function navigate(amount: number) {
    const next = shiftMonth(month, amount);
    setMonth(next);
    const first = min && min > next ? min : next;
    setFocused(first);
  }
  const days = calendarDays(month);
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <button ref={trigger} id={id} type="button" className={`${styles.trigger} ${!value ? styles.placeholder : ""}`} disabled={disabled}
      aria-haspopup="dialog" aria-expanded={open} aria-controls={popupId} onClick={show}>
      <span>{value ? fullDate.format(parseDate(value)) : "Selecciona una fecha"}</span><CalendarDays size={18} aria-hidden="true" />
    </button>
    <div ref={popup} id={popupId} popover="auto" role="dialog" aria-label={`Calendario: ${label}`} className={styles.calendar}
      onToggle={event => setOpen(event.currentTarget.matches(":popover-open"))}
      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); } }}>
      <header className={styles.header}>
        <button type="button" aria-label="Mes anterior" disabled={Boolean(min && shiftDay(month, -1) < min) || month <= "0001-01-01"} onClick={() => navigate(-1)}><ChevronLeft size={18} /></button>
        <h3 id={headingId} aria-live="polite">{monthDate.format(parseDate(month))}</h3>
        <button type="button" aria-label="Mes siguiente" disabled={Boolean(max && shiftMonth(month, 1) > max) || month >= "9999-12-01"} onClick={() => navigate(1)}><ChevronRight size={18} /></button>
      </header>
      <table role="grid" aria-labelledby={headingId}><thead><tr>{weekDays.map(day => <th key={day} scope="col" aria-label={day}>{day.slice(0, 2)}</th>)}</tr></thead>
        <tbody>{Array.from({ length: days.length / 7 }, (_, week) => <tr key={week}>
          {days.slice(week * 7, week * 7 + 7).map(day => <td key={day} aria-selected={day === value}>
            <button type="button" data-date={day} aria-label={fullDate.format(parseDate(day))} aria-current={day === today ? "date" : undefined}
              disabled={!selectable(day)} tabIndex={day === focused ? 0 : -1}
              className={`${styles.day} ${day.slice(0, 7) !== month.slice(0, 7) ? styles.outside : ""} ${day === value ? styles.selected : ""}`}
              onKeyDown={event => moveFocus(event, day)} onClick={() => select(day)}>{parseDate(day).getUTCDate()}</button>
          </td>)}
        </tr>)}</tbody>
      </table>
      <footer className={styles.footer}><button type="button" onClick={() => { onValueChange(""); close(); }}>Limpiar fecha</button>
        <button type="button" disabled={!today || !selectable(today)} onClick={() => select(today)}>Hoy</button></footer>
    </div>
  </div>;
}
