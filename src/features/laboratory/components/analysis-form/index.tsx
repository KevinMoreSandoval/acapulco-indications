"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Save } from "lucide-react";
import { DSAEmptyState, DSAFormField } from "@/shared/components";
import Modal from "@/shared/components/modal";
import type { AnalysisType } from "@/features/tests/types/analysis";
import type { AnalysisFormErrors, AnalysisFormValues } from "../../types/analysis";
import { validateAnalysis } from "../../utils/analysis";
import { createLaboratoryAnalysis } from "../../actions/analyses";
import styles from "../analyses-screen/analyses-screen.module.css";

export default function AnalysisForm({ categories, onClose, onSaved }: { categories: AnalysisType[]; onClose: () => void; onSaved: () => void }) {
  const router = useRouter();
  const [values, setValues] = useState<AnalysisFormValues>({ name: "", description: "", analysisTypeId: "" });
  const [errors, setErrors] = useState<AnalysisFormErrors>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const lock = useRef(false);

  function change(field: keyof AnalysisFormValues, value: string) {
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
    setNotice("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || saved || !categories.length) return;
    const nextErrors = validateAnalysis(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const result = await createLaboratoryAnalysis(values);
      if (!result.success) {
        setNotice(result.error);
        if (result.expired) router.replace("/login");
      } else {
        setSaved(true);
        onSaved();
      }
    } catch { setNotice("No se pudo crear la prueba. Intenta nuevamente."); }
    finally { lock.current = false; setBusy(false); }
  }

  return (
    <Modal title="Crear prueba" description="Registra los datos de la prueba. Se guardará como borrador." onClose={onClose} busy={busy}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <fieldset className={styles.fields} disabled={busy || saved || !categories.length}>
          <DSAFormField id="analysis-name" label="Nombre de la prueba" placeholder="Ej. Hemograma completo" value={values.name}
            maxLength={255} required autoComplete="off" error={errors.name} onChange={event => change("name", event.target.value)} />
          <div className={styles.field}>
            <label htmlFor="analysis-category">Categoría <span aria-hidden="true">*</span></label>
            <select id="analysis-category" value={values.analysisTypeId} required aria-invalid={Boolean(errors.analysisTypeId)}
              aria-describedby={errors.analysisTypeId ? "analysis-category-error" : undefined} onChange={event => change("analysisTypeId", event.target.value)}>
              <option value="">Selecciona una categoría</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {errors.analysisTypeId && <p id="analysis-category-error" className={styles.fieldError}>{errors.analysisTypeId}</p>}
          </div>
          <div className={styles.field}>
            <label htmlFor="analysis-description">Descripción <span className={styles.optional}>(opcional)</span></label>
            <textarea id="analysis-description" rows={3} maxLength={255} value={values.description} placeholder="Describe brevemente la prueba."
              aria-invalid={Boolean(errors.description)} aria-describedby="analysis-description-help" onChange={event => change("description", event.target.value)} />
            <p id="analysis-description-help" className={styles.help}>{errors.description || `${values.description.length}/255 caracteres`}</p>
          </div>
        </fieldset>
        {!categories.length && <DSAEmptyState compact icon={<FlaskConical size={24} />} title="No hay categorías disponibles"
          description="Se necesita al menos una categoría registrada para crear una prueba." />}
        {notice && <p className={styles.error} role="alert">{notice}</p>}
        {saved && <p className={styles.success} role="status">La prueba «{values.name.trim()}» se creó como borrador.</p>}
        <footer className={styles.formActions}>
          <button type="button" className={styles.secondary} disabled={busy} onClick={onClose}>{saved ? "Cerrar" : "Cancelar"}</button>
          <button type="submit" className={styles.primary} disabled={busy || saved || !categories.length}>
            <Save size={18} aria-hidden="true" />{saved ? "Prueba creada" : busy ? "Guardando…" : "Guardar prueba"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
