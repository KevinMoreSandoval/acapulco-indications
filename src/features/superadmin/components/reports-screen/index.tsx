"use client";

import { useState } from "react";
import { ChartNoAxesColumnIncreasing, Download, FileClock, ListOrdered } from "lucide-react";
import { DSADatePicker } from "@/shared/components";
import { validImpactPeriod, type ImpactPeriod, type ImpactReport } from "../../utils/impact-export";
import styles from "./reports-screen.module.css";

const reports = [
  { id: "summary", title: "Resumen de uso", icon: ChartNoAxesColumnIncreasing,
    description: "Visitas a las indicaciones, visitantes únicos y visitas por visitante en el período.",
    purpose: "Compara períodos de igual duración para evaluar cómo cambia el uso del sistema." },
  { id: "ranking", title: "Pruebas más consultadas", icon: ListOrdered,
    description: "Hasta 100 pruebas con más visitas, con su ID, nombre, visitas y visitantes únicos por prueba.",
    purpose: "Identifica las indicaciones con mayor demanda. Los visitantes de distintas pruebas no se deben sumar." },
  { id: "activity", title: "Actividad del catálogo", icon: FileClock,
    description: "Todas las acciones registradas en el período: creación, edición, publicación y archivo, con usuario y fecha.",
    purpose: "Analiza la participación del personal y el mantenimiento de las pruebas y sus indicaciones." },
] as const;

export default function ReportsScreen({ initialPeriod }: { initialPeriod: ImpactPeriod }) {
  const [period, setPeriod] = useState(initialPeriod);
  const [pending, setPending] = useState<ImpactReport | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function download(report: ImpactReport) {
    if (pending) return;
    setError(""); setNotice("");
    if (!validImpactPeriod(period)) { setError("Selecciona ambas fechas en orden y un período de hasta 366 días."); return; }
    setPending(report);
    try {
      const response = await fetch(`/api/superadmin/reportes?${new URLSearchParams({ ...period, report })}`, { cache: "no-store" });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(typeof body.error === "string" ? body.error : "No se pudo generar el reporte.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `impacto-${report}-${period.from}-${period.to}.csv`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Reporte generado. Se inició la descarga del archivo CSV.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo descargar el reporte. Inténtalo nuevamente.");
    } finally { setPending(null); }
  }

  return <section className={styles.screen} aria-labelledby="reports-title" aria-busy={Boolean(pending)}>
    <header className={styles.heading}><h1 id="reports-title">Reportes de impacto</h1>
      <p>Exporta datos de uso y actividad para evaluar la adopción del sistema.</p></header>
    <div className={styles.period}>
      <div><h2>Período del reporte</h2><p>Últimos 30 días por defecto. Fechas inclusivas, hora de Perú. Máximo 366 días.</p></div>
      <div className={styles.dates}>
        <DSADatePicker id="report-from" label="Desde" value={period.from} max={period.to} disabled={Boolean(pending)} onValueChange={from => { setPeriod(previous => ({ ...previous, from })); setError(""); setNotice(""); }} />
        <DSADatePicker id="report-to" label="Hasta" value={period.to} min={period.from} disabled={Boolean(pending)} onValueChange={to => { setPeriod(previous => ({ ...previous, to })); setError(""); setNotice(""); }} />
      </div>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {pending && <p role="status" className={styles.help}>Generando reporte… La actividad del catálogo puede tardar según el período seleccionado.</p>}
    <div className={styles.grid}>{reports.map(report => <article key={report.id} className={styles.card}>
      <span className={styles.icon}><report.icon size={24} aria-hidden="true" /></span>
      <h2>{report.title}</h2><p>{report.description}</p><p className={styles.purpose}>{report.purpose}</p>
      <button type="button" disabled={Boolean(pending)} onClick={() => download(report.id)} aria-label={`Exportar ${report.title} en CSV`}>
        <Download size={18} aria-hidden="true" />{pending === report.id ? "Generando…" : "Exportar CSV"}</button>
    </article>)}</div>
    <aside className={styles.notes} aria-label="Cómo interpretar los datos">
      <h2>Cómo interpretar estos datos</h2>
      <p>Los CSV se pueden abrir en Excel o importar en Power BI. Incluyen el período y la zona horaria; las fechas de actividad se exportan en UTC.</p>
      <p>Una visita es una apertura de indicaciones registrada. Los visitantes únicos se distinguen por un identificador del navegador: una misma persona puede aparecer varias veces si cambia de navegador o dispositivo.</p>
      <p>Estos datos miden uso y actividad. Para evaluar ahorro de tiempo, reducción de errores o satisfacción, compáralos con mediciones previas y encuestas al personal.</p>
      <p>Si no hay consultas, el resumen conserva los valores cero. Los reportes sin registros se descargan con sus encabezados.</p>
    </aside>
  </section>;
}
