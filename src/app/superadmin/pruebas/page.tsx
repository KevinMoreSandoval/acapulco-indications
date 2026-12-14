import type { Metadata } from "next";
import TestsScreen from "@/features/superadmin/components/tests-screen";
import { getSuperadminTests } from "@/features/superadmin/services/tests";
import { parseAnalysisPagination } from "@/features/laboratory/utils/analysis";
import { parseTestFilters } from "@/features/superadmin/utils/test-filters";

export const metadata: Metadata = { title: "Auditoría de pruebas | Centro de Salud Acapulco" };

export default async function TestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const { page } = parseAnalysisPagination(params);
  const data = await getSuperadminTests(page, parseTestFilters(params));
  return <TestsScreen {...data} />;
}
