"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartNoAxesColumnIncreasing } from "lucide-react";
import EmptyState from "../empty-state";
import type { ChartDatum } from "./types";
import styles from "./charts.module.css";

const number = new Intl.NumberFormat("es-PE");
const shorten = (value: string) => value.length > 20 ? `${value.slice(0, 19)}…` : value;

type CountBarChartProps = { data: ChartDatum[]; label: string; valueLabel: string; horizontal?: boolean };

export default function CountBarChart({ data, label, valueLabel, horizontal = false }: CountBarChartProps) {
  if (!data.some(item => item.value > 0)) return <EmptyState className={styles.empty} icon={<ChartNoAxesColumnIncreasing size={28} />} title="Sin datos para mostrar" description="El gráfico aparecerá cuando haya registros en este período o categoría." />;
  return (
    <div>
      <div className={styles.scroll} role="region" aria-label={label} tabIndex={0}>
        <div style={{ height: horizontal ? Math.max(300, data.length * 56 + 40) : 320, minWidth: !horizontal && data.length > 3 ? data.length * 110 : 0 }}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 600, height: 320 }}>
            <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 12, right: 24, left: 0, bottom: horizontal ? 4 : 28 }} accessibilityLayer>
              <CartesianGrid stroke="var(--ui-border)" horizontal={!horizontal} vertical={horizontal} />
              {horizontal ? <>
                <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--ui-muted-strong)", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={value => number.format(value)} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fill: "var(--ui-muted-strong)", fontSize: 12 }} tickFormatter={shorten} axisLine={false} tickLine={false} />
              </> : <>
                <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" height={64} tick={{ fill: "var(--ui-muted-strong)", fontSize: 12 }} tickFormatter={shorten} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} width={40} tick={{ fill: "var(--ui-muted-strong)", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={value => number.format(value)} />
              </>}
              <Tooltip formatter={value => [number.format(Number(value ?? 0)), valueLabel]} contentStyle={{ borderRadius: 8, borderColor: "var(--ui-border)", maxWidth: 300, whiteSpace: "normal" }} />
              <Bar dataKey="value" name={valueLabel} fill={horizontal ? "var(--chart-primary)" : "var(--chart-secondary)"} radius={horizontal ? [0, 5, 5, 0] : [5, 5, 0, 0]} maxBarSize={horizontal ? 38 : 110} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <details className={styles.data}>
        <summary>Ver datos del gráfico</summary>
        <table><caption>{label}</caption><thead><tr><th scope="col">Nombre</th><th scope="col">{valueLabel}</th></tr></thead>
          <tbody>{data.map(item => <tr key={item.id}><th scope="row">{item.name}</th><td>{number.format(item.value)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}
