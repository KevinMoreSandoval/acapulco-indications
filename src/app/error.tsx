"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main style={{ padding: "48px 24px", textAlign: "center" }}>
      <h1>No se pudo cargar la página</h1>
      <p>El servicio no está disponible en este momento. Intenta nuevamente.</p>
      <button type="button" onClick={reset}>Reintentar</button>
    </main>
  );
}
