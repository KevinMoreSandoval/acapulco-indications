"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, FlaskConical, ListFilter, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { DSAEmptyState, DSAToast, useToast, type ToastAction } from "@/shared/components";
import Modal from "@/shared/components/modal";
import type { LaboratoryAnalysis } from "@/features/tests/types/analysis";
import type { AnalysesScreenData } from "../../types/analysis";
import { analysisPageUrl } from "../../utils/analysis";
import { deleteLaboratoryAnalysis } from "../../actions/analyses";
import AnalysisForm from "../analysis-form";
import AnalysisFiltersPanel from "../analysis-filters";
import AnalysisStatus from "../analysis-status";
import styles from "./analyses-screen.module.css";

const numberFormatter = new Intl.NumberFormat("es-PE");
const dateFormatter = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" });

function CreationDate({ value }: { value?: string | null }) {
  if (!value || !Number.isFinite(Date.parse(value))) return <span className={styles.muted}>No disponible</span>;
  return <time dateTime={value}>{dateFormatter.format(new Date(value))}</time>;
}

export default function AnalysesScreen({ analyses, categories, sampleTypes, canCreate, canUpdate, canDelete, filters }: AnalysesScreenData) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<LaboratoryAnalysis | null>(null);
  const [deleting, setDeleting] = useState<LaboratoryAnalysis | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const { notice: toast, notify, dismiss: dismissToast } = useToast();
  const filtering = Boolean(filters.query || filters.category || filters.status || filters.from || filters.to);
  const categoryNames = new Map(categories.map(category => [category.id, category.name]));
  const categoryName = (analysis: LaboratoryAnalysis) => analysis.analysisTypeId === null ? "Sin categoría" : categoryNames.get(analysis.analysisTypeId) ?? "Categoría no disponible";
  const first = analyses.totalElements ? analyses.page * analyses.size + 1 : 0;
  const last = Math.min((analyses.page + 1) * analyses.size, analyses.totalElements);

  function navigate(page: number) {
    startTransition(() => router.push(analysisPageUrl({ page }, filters), { scroll: false }));
  }

  return (
    <section className={styles.screen} aria-labelledby="analyses-title" aria-busy={pending}>
      <header className={styles.heading}>
        <div><h1 id="analyses-title">Pruebas de laboratorio</h1><p>Administra las pruebas y su contenido de preparación e indicaciones.</p></div>
      </header>
      <div className={styles.toolbar}>
        <form action="/admin/pruebas" className={styles.searchForm} key={JSON.stringify(filters)}>
          <label className={styles.search}><Search size={17} aria-hidden="true" /><span className={styles.srOnly}>Buscar pruebas por nombre o descripción</span>
            <input type="search" name="q" maxLength={255} defaultValue={filters.query} placeholder="Buscar por nombre o descripción" /></label>
          <input type="hidden" name="category" value={filters.category} />
          <input type="hidden" name="status" value={filters.status} />
          {filters.from && <input type="hidden" name="from" value={filters.from} />}
          {filters.to && <input type="hidden" name="to" value={filters.to} />}
          <button type="submit" className={styles.secondary}>Buscar</button>
        </form>
        <button type="button" className={styles.secondary} disabled={pending} aria-haspopup="dialog" aria-expanded={showFilters} onClick={() => setShowFilters(true)}><ListFilter size={17} aria-hidden="true" />Filtros{filtering && <span className={styles.filterDot} />}</button>
        <button type="button" className={styles.primary} disabled={!canCreate || pending} title={!canCreate ? "No tienes permiso para crear pruebas" : undefined} onClick={() => setCreating(true)}>
          <Plus size={19} aria-hidden="true" />Crear prueba
        </button>
      </div>
      {filtering && <p className={styles.activeFilters}>Resultados filtrados <Link href="/admin/pruebas">Limpiar filtros</Link></p>}
      {pending && <p className={styles.help} role="status">Cargando pruebas…</p>}
      <div className={styles.panel}>
        <div className={styles.tableScroll} role="region" aria-label="Listado de pruebas de laboratorio" tabIndex={0}>
          <table className={styles.table}>
            <caption className={styles.srOnly}>Pruebas de laboratorio: nombre, categoría, estado, fecha de creación y acciones</caption>
            <thead><tr><th scope="col">Nombre de la prueba</th><th scope="col">Categoría</th><th scope="col">Estado</th><th scope="col">Fecha de creación</th><th scope="col">Acciones</th></tr></thead>
            <tbody>
              {analyses.content.map(analysis => (
                <tr key={analysis.id} className={styles.clickableRow} onClick={event => {
                  if (!(event.target instanceof Element) || event.target.closest("a, button") || event.ctrlKey || event.metaKey || event.shiftKey || window.getSelection()?.toString()) return;
                  router.push(`/admin/pruebas/${analysis.id}`);
                }}>
                  <th scope="row" className={styles.name}><Link href={`/admin/pruebas/${analysis.id}`} className={styles.nameLink}>{analysis.name}</Link></th>
                  <td>{categoryName(analysis)}</td>
                  <td><AnalysisStatus status={analysis.status} /></td>
                  <td className={styles.date}><CreationDate value={analysis.createdAt} /></td>
                  <td><div className={styles.rowActions}>
                    {canUpdate && <button className={styles.detailAction} type="button" aria-label={`Editar ${analysis.name}`} title="Editar prueba" onClick={() => setEditing(analysis)}>
                      <Pencil size={18} aria-hidden="true" /><span className={styles.srOnly}>Editar prueba</span>
                    </button>}
                    {canDelete && <button className={`${styles.detailAction} ${styles.deleteAction}`} type="button" aria-label={`Eliminar ${analysis.name}`} title="Eliminar prueba" onClick={() => setDeleting(analysis)}>
                      <Trash2 size={18} aria-hidden="true" /><span className={styles.srOnly}>Eliminar prueba</span>
                    </button>}
                  </div></td>
                </tr>
              ))}
              {!analyses.content.length && <tr><td colSpan={5}>
                <DSAEmptyState icon={<FlaskConical size={28} />} title={filtering ? "No se encontraron pruebas" : "Todavía no hay pruebas registradas"}
                  description={filtering ? "Prueba con otro nombre, categoría o estado." : "Crea la primera prueba para empezar a organizar el catálogo del laboratorio."}
                  action={filtering ? <Link href="/admin/pruebas">Limpiar filtros</Link> : canCreate ? <button type="button" onClick={() => setCreating(true)}>Crear primera prueba</button> : undefined} />
              </td></tr>}
            </tbody>
          </table>
        </div>
        <footer className={styles.pagination}>
          <p role="status">Mostrando {numberFormatter.format(first)}–{numberFormatter.format(last)} de {numberFormatter.format(analyses.totalElements)} pruebas</p>
          <nav className={styles.pageButtons} aria-label="Paginación de pruebas">
            <span>Página {analyses.page + 1} de {Math.max(1, analyses.totalPages)}</span>
            <button type="button" aria-label="Primera página" disabled={pending || analyses.page === 0} onClick={() => navigate(0)}><ChevronFirst size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Página anterior" disabled={pending || analyses.page === 0} onClick={() => navigate(analyses.page - 1)}><ChevronLeft size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Página siguiente" disabled={pending || analyses.page >= analyses.totalPages - 1} onClick={() => navigate(analyses.page + 1)}><ChevronRight size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Última página" disabled={pending || analyses.page >= analyses.totalPages - 1} onClick={() => navigate(analyses.totalPages - 1)}><ChevronLast size={18} aria-hidden="true" /></button>
          </nav>
        </footer>
      </div>
      {creating && <AnalysisForm categories={categories} sampleTypes={sampleTypes} onClose={() => setCreating(false)} onSaved={() => router.refresh()} notify={notify} />}
      {editing && <AnalysisForm key={editing.id} categories={categories} sampleTypes={sampleTypes} analysis={editing} onClose={() => setEditing(null)} onSaved={() => router.refresh()} notify={notify} />}
      {deleting && <DeleteAnalysisDialog analysis={deleting} onClose={() => setDeleting(null)} onChanged={() => router.refresh()} notify={notify} />}
      {showFilters && <AnalysisFiltersPanel filters={filters} categories={categories} onClose={() => setShowFilters(false)} onApply={nextFilters => {
        setShowFilters(false);
        startTransition(() => router.push(analysisPageUrl({ page: 0 }, nextFilters), { scroll: false }));
      }} />}
      <DSAToast notice={toast} onDismiss={dismissToast} />
    </section>
  );
}

function DeleteAnalysisDialog({ analysis, onClose, onChanged, notify }: {
  analysis: LaboratoryAnalysis; onClose: () => void; onChanged: () => void; notify: (action: ToastAction, title: string, message: string) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const lock = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || saved) return;
    lock.current = true;
    setBusy(true);
    try {
      const result = await deleteLaboratoryAnalysis(analysis.id);
      if (!result.success) {
        notify("error", "No se pudo eliminar la prueba", result.error);
        if (result.expired) router.replace("/login");
      } else {
        setSaved(true);
        notify("delete", "Prueba eliminada", `«${analysis.name}» se eliminó correctamente.`);
        onChanged();
      }
    } catch {
      notify("error", "No se pudo eliminar la prueba", "Intenta nuevamente.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <Modal title="Eliminar prueba" description="Confirma si deseas eliminar esta prueba." onClose={onClose} busy={busy}>
    <form className={styles.form} onSubmit={submit}>
      <p>Se eliminará «{analysis.name}» del listado y de la consulta de indicaciones.</p>
      {saved && <p className={styles.success} role="status">La prueba se eliminó correctamente.</p>}
      <footer className={styles.formActions}>
        <button type="button" className={styles.secondary} disabled={busy} onClick={onClose}>{saved ? "Cerrar" : "Cancelar"}</button>
        <button type="submit" className={styles.dangerButton} disabled={busy || saved}>{busy ? "Eliminando…" : saved ? "Eliminada" : "Eliminar prueba"}</button>
      </footer>
    </form>
  </Modal>;
}
