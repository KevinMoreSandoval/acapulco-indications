"use client";

import { useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, BookOpenText, ClipboardList, FileText, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import Modal from "@/shared/components/modal";
import { DSAEmptyState, DSAToast, useToast, type ToastAction } from "@/shared/components";
import type { LaboratoryAnalysis } from "@/features/tests/types/analysis";
import { analysisSections, MAX_ANALYSIS_CONTENT_LENGTH, type AnalysisDetailItem, type AnalysisSectionKey } from "../../config/analysis-sections";
import { changeAnalysisPublication, deleteAnalysisContent, saveAnalysisContent } from "../../actions/analysis-detail";
import common from "../analyses-screen/analyses-screen.module.css";
import AnalysisStatus from "../analysis-status";
import { useAnalysisBreadcrumb } from "../laboratory-shell/breadcrumb-context";
import styles from "./managed-analysis-screen.module.css";

const sectionIcons = [ClipboardList, BookOpenText, FileText];
type Props = { analysis: LaboratoryAnalysis; sections: Record<AnalysisSectionKey, AnalysisDetailItem[]>;
  permissions: { create: boolean; update: boolean; delete: boolean; publish: boolean } };
type Editor = { mode: "create" | "edit" | "delete"; section: AnalysisSectionKey; item?: AnalysisDetailItem };

export default function ManagedAnalysisScreen({ analysis, sections, permissions }: Props) {
  const router = useRouter();
  const [active, setActive] = useState<AnalysisSectionKey>("conditions");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [draggedItemId, setDraggedItemId] = useState<number | null>(null);
  const [dropTargetId, setDropTargetId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);
  const { notice: toast, notify, dismiss: dismissToast } = useToast();
  const reorderLock = useRef(false);
  const section = analysisSections.find(section => section.key === active)!;
  useAnalysisBreadcrumb(analysis.name, section.label);
  const items = sections[active];
  async function persistOrder(sectionKey: AnalysisSectionKey, orderedItems: AnalysisDetailItem[]) {
    if (reorderLock.current || !permissions.update) return;
    const changed = orderedItems
      .map((item, displayOrder) => ({ item, displayOrder }))
      .filter(({ item, displayOrder }) => item.displayOrder !== displayOrder);
    if (!changed.length) return;

    reorderLock.current = true;
    setReordering(true);
    let failed = false;
    try {
      for (const { item, displayOrder } of changed) {
        const result = await saveAnalysisContent({
          analysisId: analysis.id, section: sectionKey, itemId: item.id, text: item.text, displayOrder,
        });
        if (!result.success) {
          notify("error", "No se pudo actualizar el orden", result.error);
          if (result.expired) router.replace("/login");
          failed = true;
          break;
        }
      }
      if (!failed) notify("order", "Orden actualizado", "El contenido quedó en la nueva posición.");
    } catch {
      notify("error", "No se pudo actualizar el orden", "Actualiza la página e intenta nuevamente.");
    } finally {
      reorderLock.current = false;
      setDraggedItemId(null);
      setDropTargetId(null);
      setReordering(false);
      router.refresh();
    }
  }
  function moveItem(itemId: number, targetIndex: number) {
    if (reordering || !permissions.update) return;
    const sourceIndex = items.findIndex(item => item.id === itemId);
    if (sourceIndex < 0 || targetIndex < 0 || targetIndex >= items.length || sourceIndex === targetIndex) return;
    const ordered = [...items];
    const [item] = ordered.splice(sourceIndex, 1);
    ordered.splice(targetIndex, 0, item);
    void persistOrder(active, ordered);
  }
  function handleDrop(event: DragEvent<HTMLTableRowElement>, targetId: number) {
    event.preventDefault();
    const draggedId = draggedItemId ?? Number(event.dataTransfer.getData("text/plain"));
    const sourceIndex = items.findIndex(item => item.id === draggedId);
    const targetIndex = items.findIndex(item => item.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
    const ordered = [...items];
    const [item] = ordered.splice(sourceIndex, 1);
    ordered.splice(targetIndex, 0, item);
    void persistOrder(active, ordered);
  }
  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % analysisSections.length;
    else if (event.key === "ArrowLeft") next = (index + analysisSections.length - 1) % analysisSections.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = analysisSections.length - 1;
    else return;
    event.preventDefault();
    setActive(analysisSections[next].key);
    document.getElementById(`tab-${analysisSections[next].key}`)?.focus();
  }

  return <section className={styles.screen} aria-labelledby="managed-analysis-title">
    <header className={styles.heading}>
      <Link href="/admin/pruebas" className={styles.back} aria-label="Volver a las pruebas"><ArrowLeft size={20} /></Link>
      <div className={styles.title}>
        <h1 id="managed-analysis-title">{analysis.name}</h1>
        <p>Gestiona las condiciones, indicaciones e interpretaciones de esta prueba.</p>
      </div>
      <div className={styles.headerActions}>
        <AnalysisStatus status={analysis.status} archivedAt={analysis.archivedAt} />
        {permissions.publish && <button className={common.secondary} type="button" onClick={() => setPublishing(true)}><ArrowLeftRight size={17} />Cambiar estado</button>}
      </div>
    </header>
    <div className={styles.tabs} role="tablist" aria-label="Contenido de la prueba">
      {analysisSections.map((item, index) => {
        const Icon = sectionIcons[index];
        return <button key={item.key} type="button" role="tab" id={`tab-${item.key}`} aria-controls={`panel-${item.key}`}
          aria-selected={active === item.key} tabIndex={active === item.key ? 0 : -1} className={active === item.key ? styles.activeTab : undefined}
          onClick={() => setActive(item.key)} onKeyDown={event => moveTab(event, index)}>
          <Icon size={18} aria-hidden="true" />{item.label}<span className={styles.count}>{sections[item.key].length}</span>
        </button>;
      })}
    </div>
    <section className={styles.section} role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} tabIndex={0}>
      <div className={styles.sectionHeading}><div><h2>{section.label}</h2><p>{section.description}</p></div>
        {permissions.create && <button type="button" className={common.primary} onClick={() => setEditor({ mode: "create", section: active })}><Plus size={18} />Agregar {section.singular}</button>}
      </div>
      {permissions.update && items.length > 1 && <p className={styles.orderHelp}>Arrastra el icono de una fila para cambiar el orden; también puedes usar las flechas del teclado.</p>}
      {items.length ? <div className={styles.tableScroll}><table className={styles.table}>
        <caption className={common.srOnly}>{section.label} registradas para {analysis.name}</caption>
        <thead><tr><th scope="col">Orden</th><th scope="col">Contenido</th><th scope="col" className={styles.actionsColumn}>Acciones</th></tr></thead>
        <tbody>{items.map((item, index) => <tr key={item.id}
          className={dropTargetId === item.id ? styles.dropTarget : undefined}
          onDragOver={event => { if (permissions.update && draggedItemId !== null) { event.preventDefault(); setDropTargetId(item.id); } }}
          onDrop={event => handleDrop(event, item.id)}>
          <td><div className={styles.orderCell}>
            {permissions.update && <button type="button" className={styles.dragHandle} draggable={!reordering} disabled={reordering}
              aria-label={`Reordenar ${section.singular} de orden ${index + 1}. Usa las flechas para cambiar su posición.`}
              title="Arrastra para cambiar el orden"
              onDragStart={event => { setDraggedItemId(item.id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", String(item.id)); }}
              onDragEnd={() => { setDraggedItemId(null); setDropTargetId(null); }}
              onKeyDown={event => {
                if (event.key === "ArrowUp") { event.preventDefault(); moveItem(item.id, index - 1); }
                else if (event.key === "ArrowDown") { event.preventDefault(); moveItem(item.id, index + 1); }
              }}><GripVertical size={17} aria-hidden="true" /></button>}
            <span className={styles.order}>{index + 1}</span>
          </div></td><td className={styles.text}>{item.text}</td>
          <td><div className={styles.itemActions}>
            {permissions.update && <button type="button" aria-label={`Editar ${section.singular} de orden ${index + 1}`} title="Editar" onClick={() => setEditor({ mode: "edit", section: active, item })}><Pencil size={17} /></button>}
            {permissions.delete && <button type="button" className={styles.delete} aria-label={`Eliminar ${section.singular} de orden ${index + 1}`} title="Eliminar" onClick={() => setEditor({ mode: "delete", section: active, item })}><Trash2 size={17} /></button>}
            {!permissions.update && !permissions.delete && <span className={styles.readOnly}>Solo lectura</span>}
          </div></td>
        </tr>)}</tbody>
      </table>
      <p className={styles.total}>{items.length} {items.length === 1 ? "registro" : "registros"}</p></div>
        : <div className={styles.empty}><DSAEmptyState icon={<FileText size={28} />} title={`Sin ${section.label.toLocaleLowerCase("es")}`}
          description={`Todavía no se ha agregado contenido a esta sección de la prueba.${permissions.create ? " Agrega el primer registro para completarla." : " Un usuario con permiso de creación puede agregarlo."}`}
          action={permissions.create ? <button type="button" onClick={() => setEditor({ mode: "create", section: active })}>Agregar {section.singular}</button> : undefined} /></div>}
    </section>
    {editor && <ContentEditor analysisId={analysis.id} editor={editor} nextOrder={Math.min(2147483647, sections[editor.section].reduce((max, item) => Math.max(max, item.displayOrder), -1) + 1)}
      notify={notify} onClose={() => setEditor(null)} />}
    {publishing && <PublicationDialog analysis={analysis} notify={notify} onClose={() => setPublishing(false)} />}
    <DSAToast notice={toast} onDismiss={dismissToast} />
  </section>;
}

function ContentEditor({ analysisId, editor, nextOrder, notify, onClose }: {
  analysisId: string; editor: Editor; nextOrder: number; notify: (action: ToastAction, title: string, message: string) => void; onClose: () => void;
}) {
  const router = useRouter();
  const section = analysisSections.find(section => section.key === editor.section)!;
  const removing = editor.mode === "delete";
  const [text, setText] = useState(editor.item?.text ?? "");
  const displayOrder = editor.item?.displayOrder ?? nextOrder;
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const trimmedText = text.trim();
  const canSubmit = !busy && (removing || (trimmedText.length > 0
    && trimmedText.length <= MAX_ANALYSIS_CONTENT_LENGTH
    && (editor.mode === "create" || trimmedText !== (editor.item?.text ?? "").trim())));
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !canSubmit) return;
    lock.current = true; setBusy(true);
    try {
      const result = removing ? await deleteAnalysisContent(analysisId, editor.section, editor.item!.id)
        : await saveAnalysisContent({ analysisId, section: editor.section, itemId: editor.item?.id, text, displayOrder });
      if (result.success) {
        const action = removing ? "delete" : editor.mode === "edit" ? "update" : "create";
        const title = removing ? "Contenido eliminado" : editor.mode === "edit" ? "Contenido actualizado" : "Contenido agregado";
        const message = removing ? `La ${section.singular} se eliminó correctamente.`
          : editor.mode === "edit" ? `La ${section.singular} se actualizó correctamente.` : `La ${section.singular} se agregó correctamente.`;
        notify(action, title, message);
        router.refresh();
        onClose();
      } else {
        notify("error", removing ? "No se pudo eliminar" : "No se pudo guardar", result.error);
        if (result.expired) router.replace("/login");
      }
    } catch { notify("error", "No se pudo completar la operación", "Intenta nuevamente."); }
    finally { setBusy(false); lock.current = false; }
  }
  return <Modal title={`${removing ? "Eliminar" : editor.mode === "edit" ? "Editar" : "Agregar"} ${section.singular}`} onClose={onClose} busy={busy}>
    <form className={common.form} onSubmit={submit} noValidate>
      {removing ? <><p>Se eliminará este registro de {section.singular} de la prueba.</p><blockquote className={styles.preview}>{text}</blockquote></>
        : <fieldset className={common.fields} disabled={busy}>
          <div className={common.field}><label htmlFor="content-text">Contenido <span aria-hidden="true">*</span></label>
            <textarea id="content-text" rows={7} value={text} maxLength={MAX_ANALYSIS_CONTENT_LENGTH} required onChange={event => setText(event.target.value)} aria-describedby="content-help" />
            <p id="content-help" className={common.help}>{text.length}/{MAX_ANALYSIS_CONTENT_LENGTH} caracteres</p></div>
        </fieldset>}
      <footer className={common.formActions}><button type="button" className={common.secondary} disabled={busy} onClick={onClose}>Cancelar</button>
        <button type="submit" className={removing ? styles.dangerButton : common.primary} disabled={!canSubmit}>{busy ? "Procesando…" : removing ? "Eliminar registro" : "Guardar contenido"}</button></footer>
    </form>
  </Modal>;
}

function PublicationDialog({ analysis, notify, onClose }: {
  analysis: LaboratoryAnalysis; notify: (action: ToastAction, title: string, message: string) => void; onClose: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [status] = useState<"DRAFT" | "PUBLISHED">(() => analysis.status === "DRAFT" ? "PUBLISHED" : "DRAFT");
  async function submit(event: FormEvent) {
    event.preventDefault(); if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const result = await changeAnalysisPublication(analysis.id, status);
      if (result.success) {
        notify("publish", "Estado actualizado", "El estado de la prueba se actualizó correctamente.");
        router.refresh();
        onClose();
      } else {
        notify("error", status === "PUBLISHED" ? "No se pudo publicar la prueba" : "No se pudo cambiar el estado", result.error);
        if (result.expired) router.replace("/login");
      }
    } catch { notify("error", "No se pudo cambiar el estado", "Comprueba tu conexión e inténtalo de nuevo."); }
    finally { setBusy(false); lock.current = false; }
  }
  return <Modal title="Cambiar estado de la prueba" onClose={onClose} busy={busy}>
    <form className={common.form} onSubmit={submit}>
      <p>{status === "PUBLISHED" ? "Al publicar, la prueba y su contenido estarán disponibles en la consulta pública de indicaciones." : "Al pasar a borrador, la prueba dejará de estar disponible en la consulta pública de indicaciones."}</p>
      {status === "PUBLISHED" && <p className={common.help}>Para publicar, la prueba debe tener al menos una condición, una indicación y una interpretación. Puedes agregarlas desde las pestañas de la prueba.</p>}
      <footer className={common.formActions}><button type="button" className={common.secondary} disabled={busy} onClick={onClose}>Cancelar</button>
        <button type="submit" className={common.primary} disabled={busy}>{busy ? "Guardando…" : status === "PUBLISHED" ? "Publicar prueba" : "Pasar a borrador"}</button></footer>
    </form>
  </Modal>;
}
