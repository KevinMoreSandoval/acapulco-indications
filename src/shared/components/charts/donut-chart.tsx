"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartPie } from "lucide-react";
import EmptyState from "../empty-state";
import type { ChartDatum } from "./types";
import styles from "./charts.module.css";

const number = new Intl.NumberFormat("es-PE");
const colors = ["var(--chart-primary)", "var(--chart-secondary)", "var(--chart-tertiary)"];

export default function DonutChart({ data, label }: { data: ChartDatum[]; label: string }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total) return <EmptyState className={styles.empty} icon={<ChartPie size={28} />} title="Sin datos de distribución" description="La distribución aparecerá cuando haya registros disponibles." />;
  const series = data.map((item, index) => ({ ...item, fill: item.fill ?? colors[index % colors.length] }));
  return (
    <div aria-label={label}>
      <div className={styles.donut}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 400, height: 270 }}>
          <PieChart accessibilityLayer>
            <Pie data={series} dataKey="value" nameKey="name" innerRadius="65%" outerRadius="88%" stroke="none" isAnimationActive={false} />
            <Tooltip formatter={value => number.format(Number(value ?? 0))} />
          </PieChart>
        </ResponsiveContainer>
        <div className={styles.total}><strong>{number.format(total)}</strong><span>Total</span></div>
      </div>
      <ul className={styles.legend}>
        {series.map(item => <li key={item.id}><span className={styles.swatch} style={{ background: item.fill }} aria-hidden="true" />{item.name}: <strong>{number.format(item.value)}</strong></li>)}
      </ul>
    </div>
  );
}
