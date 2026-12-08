"use client";

export default function UsersError({ reset }: { reset: () => void }) {
  return <section role="alert"><h1>No se pudieron cargar los usuarios</h1><p>Intenta nuevamente para consultar las cuentas del sistema.</p><button type="button" onClick={reset}>Reintentar</button></section>;
}
