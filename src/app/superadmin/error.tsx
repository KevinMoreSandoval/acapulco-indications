"use client";

export default function SuperadminError({ reset }: { reset: () => void }) {
  return (
    <section role="alert">
      <h1>No se pudieron cargar los indicadores</h1>
      <p>Intenta nuevamente para consultar la información actualizada.</p>
      <button type="button" onClick={reset}>Reintentar</button>
    </section>
  );
}
