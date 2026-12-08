"use client";

import { useActionState } from "react";
import { logout } from "../../actions";

export default function LogoutButton() {
  const [error, action, pending] = useActionState(logout, "");
  return (
    <form action={action}>
      <button type="submit" disabled={pending}>{pending ? "Cerrando sesión…" : "Cerrar sesión"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
