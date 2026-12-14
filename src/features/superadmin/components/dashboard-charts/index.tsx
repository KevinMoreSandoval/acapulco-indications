import ChartCard from "@/shared/components/chart-card";
import DonutChart from "@/shared/components/charts/donut-chart";
import CountBarChart from "@/shared/components/charts/count-bar-chart";
import type { SuperadminDashboardMetrics } from "../../types/dashboard";
import styles from "./dashboard-charts.module.css";

const number = new Intl.NumberFormat("es-PE");

export default function DashboardCharts({ metrics }: { metrics: SuperadminDashboardMetrics }) {
  const states = [
    { id: "published", name: "Publicadas", value: metrics.publishedTests, fill: "var(--chart-primary)" },
    { id: "draft", name: "Borradores", value: metrics.draftTests, fill: "var(--chart-secondary)" },
  ];
  const categories = [...metrics.testsByCategory].sort((a, b) => b.totalTests - a.totalTests || a.name.localeCompare(b.name, "es"))
    .map(item => ({ id: String(item.categoryId ?? "uncategorized"), name: item.name, value: item.totalTests }));
  const ranking = [...metrics.mostViewed].sort((a, b) => b.visits - a.visits || a.analysisId.localeCompare(b.analysisId)).slice(0, 8)
    .map(item => ({ id: String(item.analysisId), name: item.name, value: item.visits }));
  const leadingCategory = categories[0];
  const leadingTest = ranking[0];
  const tiedCategories = categories.filter(item => item.value === leadingCategory?.value).length;
  const tiedTests = ranking.filter(item => item.value === leadingTest?.value).length;
  return (
    <div className={styles.charts}>
      <ChartCard title="Pruebas por estado" description="Distribución actual del catálogo."
        footer={metrics.totalTests ? `${number.format(metrics.publishedTests)} publicadas y ${number.format(metrics.draftTests)} en borrador.` : "Todavía no hay pruebas registradas."}>
        <DonutChart data={states} label="Distribución de pruebas publicadas y borradores" />
      </ChartCard>
      <ChartCard title="Pruebas por categoría" description="Cantidad de pruebas, incluidas las que están en borrador."
        footer={!leadingCategory ? "Todavía no hay categorías con pruebas." : tiedCategories > 1
          ? `${tiedCategories} categorías comparten el primer lugar con ${number.format(leadingCategory.value)} pruebas.`
          : `${leadingCategory.name} concentra ${number.format(leadingCategory.value)} pruebas.`}>
        <CountBarChart data={categories} label="Cantidad de pruebas por categoría" valueLabel="Pruebas" />
      </ChartCard>
      <div className={styles.fullWidth}>
        <ChartCard title="Pruebas más consultadas" description="Hasta ocho pruebas, ordenadas por visitas en los últimos 30 días."
          footer={!leadingTest ? "Todavía no se han registrado visitas en este período." : tiedTests > 1
            ? `${tiedTests} pruebas comparten el primer lugar con ${number.format(leadingTest.value)} visitas.`
            : `${leadingTest.name} encabeza las consultas con ${number.format(leadingTest.value)} visitas.`}>
          <CountBarChart data={ranking} label="Pruebas más consultadas en los últimos 30 días" valueLabel="Visitas" horizontal />
        </ChartCard>
      </div>
    </div>
  );
}
