"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Save, TestTubes } from "lucide-react";
import { DSAEmptyState, DSAFormField, DSASelectField, type ToastAction } from "@/shared/components";
import CategoryLabel from "../category-label";
import Modal from "@/shared/components/modal";
import type { AnalysisType, LaboratoryAnalysis, SampleType } from "@/features/tests/types/analysis";
import type { AnalysisFormErrors, AnalysisFormValues } from "../../types/analysis";
import { validateAnalysis } from "../../utils/analysis";
import { createLaboratoryAnalysis, updateLaboratoryAnalysis } from "../../actions/analyses";
import styles from "../analyses-screen/analyses-screen.module.css";
import sampleStyles from "./analysis-form.module.css";

export default function AnalysisForm({ categories, sampleTypes, analysis, onClose, onSaved, notify }: {
  categories: AnalysisType[]; sampleTypes: SampleType[]; analysis?: LaboratoryAnalysis; onClose: () => void; onSaved: () => void;
  notify: (action: ToastAction, title: string, message: string) => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<AnalysisFormValues>({
    name: analysis?.name ?? "", description: analysis?.description ?? "", analysisTypeId: analysis?.analysisTypeId ? String(analysis.analysisTypeId) : "",
    sampleTypeIds: analysis?.sampleTypeIds ?? [],
  });
  const [errors, setErrors] = useState<AnalysisFormErrors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const lock = useRef(false);
  const initialSampleIds = analysis?.sampleTypeIds ?? [];
  const hasChanges = !analysis || values.name.trim() !== analysis.name.trim()
    || values.description.trim() !== (analysis.description ?? "").trim()
    || values.analysisTypeId !== String(analysis.analysisTypeId ?? "")
    || values.sampleTypeIds.length !== initialSampleIds.length
    || values.sampleTypeIds.some(id => !initialSampleIds.includes(id));
  const canSubmit = !busy && !saved && hasChanges && Object.keys(validateAnalysis(values)).length === 0
    && categories.some(category => String(category.id) === values.analysisTypeId);
  const submitLabel = busy ? "Guardando…" : saved ? "Guardado" : analysis ? "Guardar cambios" : "Guardar prueba";

  function change(field: Exclude<keyof AnalysisFormValues, "sampleTypeIds">, value: string) {
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !canSubmit) return;
    const nextErrors = validateAnalysis(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    lock.current = true;
    setBusy(true);
    try {
      const result = analysis ? await updateLaboratoryAnalysis(analysis.id, values) : await createLaboratoryAnalysis(values);
      if (!result.success) {
        notify("error", `No se pudo ${analysis ? "editar" : "crear"} la prueba`, result.error);
        if (result.expired) router.replace("/login");
      } else {
        setSaved(true);
        notify(analysis ? "update" : "create", analysis ? "Prueba actualizada" : "Prueba creada",
          analysis ? `Se actualizaron los datos de «${values.name.trim()}».` : `«${values.name.trim()}» se creó como borrador.`);
        onSaved();
        if (!analysis) onClose();
      }
    } catch { notify("error", `No se pudo ${analysis ? "editar" : "crear"} la prueba`, "Intenta nuevamente."); }
    finally { lock.current = false; setBusy(false); }
  }

  return (
    <Modal title={analysis ? "Editar una prueba" : "Registrar una prueba"} description={analysis ? "Actualiza los datos de la prueba." : "Registra los datos de la prueba. Se guardará como borrador."} onClose={onClose} busy={busy} size="extraWide">
      <form className={sampleStyles.form} onSubmit={submit} noValidate>
        <fieldset className={sampleStyles.layout} disabled={busy || saved || !categories.length}>
          <fieldset className={sampleStyles.details}>
            <legend>Datos de la prueba</legend>
            <DSAFormField id="analysis-name" label="Nombre de la prueba" placeholder="Ej. Hemograma completo" value={values.name}
              maxLength={255} required autoComplete="off" error={errors.name} onChange={event => change("name", event.target.value)} />
            <DSASelectField id="analysis-category" label="Categoría" placeholder="Selecciona una categoría" value={values.analysisTypeId}
              required error={errors.analysisTypeId} disabled={busy || saved || !categories.length}
              onValueChange={id => change("analysisTypeId", id)}
              options={categories.map(category => ({ value: String(category.id), label: category.name, content: <CategoryLabel category={category} /> }))} />

            <div className={styles.field}>
              <label htmlFor="analysis-description">Descripción <span className={styles.optional}>(opcional)</span></label>
              <textarea id="analysis-description" className={sampleStyles.description} rows={3} maxLength={255} value={values.description} placeholder="Describe brevemente la prueba."
                aria-invalid={Boolean(errors.description)} aria-describedby="analysis-description-help" onChange={event => change("description", event.target.value)} />
              <p id="analysis-description-help" className={styles.help}>{errors.description || `${values.description.length}/255 caracteres`}</p>
            </div>
          </fieldset>
          <fieldset className={sampleStyles.samples} aria-describedby="analysis-samples-help" aria-invalid={Boolean(errors.sampleTypeIds)}>
            <legend>Tipos de muestra <span className={styles.optional}>(opcional)</span></legend>
            <p id="analysis-samples-help" className={styles.help}>Selecciona una o varias muestras que requiere la prueba.</p>
            {sampleTypes.length ? <div className={sampleStyles.options}>
              {sampleTypes.map(sample => <label key={sample.id} className={sampleStyles.option}>
                <input type="checkbox" name="sampleTypeIds" value={String(sample.id)} checked={values.sampleTypeIds.includes(sample.id)}
                  disabled={busy || (values.sampleTypeIds.length >= 50 && !values.sampleTypeIds.includes(sample.id))}
                  onChange={event => {
                    const checked = event.target.checked;
                    setValues(previous => ({ ...previous, sampleTypeIds: checked ? [...previous.sampleTypeIds, sample.id] : previous.sampleTypeIds.filter(id => id !== sample.id) }));
                    setErrors(previous => ({ ...previous, sampleTypeIds: undefined }));
                  }} />
                <span className={sampleStyles.sampleName}>{sample.name}</span>
              </label>)}
            </div> : <DSAEmptyState compact icon={<TestTubes size={24} />} title="No hay tipos de muestra disponibles"
              description="Puedes guardar la prueba y asociar las muestras cuando estén registradas." />}
            {errors.sampleTypeIds && <p className={styles.fieldError} role="alert">{errors.sampleTypeIds}</p>}
          </fieldset>
        </fieldset>
        {!categories.length && <DSAEmptyState compact icon={<FlaskConical size={24} />} title="No hay categorías disponibles"
          description="Se necesita al menos una categoría registrada para crear una prueba." />}
        {saved && <p className={styles.success} role="status">{analysis ? "Los cambios se guardaron correctamente." : "La prueba se guardó como borrador."}</p>}
        <footer className={styles.formActions}>
          <button type="button" className={styles.secondary} disabled={busy} onClick={onClose}>{saved ? "Cerrar" : "Cancelar"}</button>
          <button type="submit" className={styles.primary} disabled={!canSubmit}>
            <Save size={18} aria-hidden="true" />{submitLabel}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
