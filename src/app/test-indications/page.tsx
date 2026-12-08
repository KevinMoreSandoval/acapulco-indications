import AnalysisCatalog from "@/features/tests/components/catalog";
import { getPublicCatalog } from "@/features/tests/services/analyses";
import styles from "./page.module.css";
import CatalogHeading from "./heading";

export default async function TestIndicationsPage() {
  const catalog = await getPublicCatalog();
  return (
    <>
      <CatalogHeading />
      <div className={styles.containerData}><AnalysisCatalog {...catalog} /></div>
    </>
  );
}
