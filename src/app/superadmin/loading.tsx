import DashboardKpis from "@/features/superadmin/components/dashboard-kpis";

export default function SuperadminLoading() {
  return (
    <section aria-label="Dashboard" aria-busy="true">
      <p role="status">Cargando indicadores del sistema…</p>
      <DashboardKpis />
    </section>
  );
}
