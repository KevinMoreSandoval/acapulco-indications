"use client";

import { useState, type FormEvent } from "react";
import { Filter, Plus } from "lucide-react";
import { DSASearchInput, DSASelectField } from "@/shared/components";
import type { UserFilters, UserRole } from "../../types/user";
import styles from "../users-screen/users-screen.module.css";

export default function UsersToolbar({ filters, roles, canCreate, pending, onFiltersChange, onCreate }: {
  filters: UserFilters; roles: UserRole[]; canCreate: boolean; pending: boolean;
  onFiltersChange: (change: Partial<UserFilters>) => void; onCreate: () => void;
}) {
  const [search, setSearch] = useState(filters.search);
  const [expanded, setExpanded] = useState(Boolean(filters.active || filters.roleId));
  function submit(event: FormEvent) { event.preventDefault(); onFiltersChange({ search: search.trim(), page: 0 }); }
  return <div>
    <div className={styles.toolbar}>
      <form className={styles.searchForm} onSubmit={submit}>
        <DSASearchInput className={styles.search} placeholder="Buscar usuario…" ariaLabel="Buscar usuario por nombre o correo" value={search} onChange={setSearch} />
        <button className={styles.secondary} type="submit" disabled={pending}>Buscar</button>
      </form>
      <button className={styles.secondary} type="button" aria-expanded={expanded} aria-controls="users-filters" onClick={() => setExpanded(previous => !previous)}><Filter size={18} />Filtros{(filters.active || filters.roleId) && <span className={styles.filterDot} />}</button>
      {canCreate && <button className={styles.primary} type="button" disabled={pending} onClick={onCreate}><Plus size={19} />Nuevo usuario</button>}
    </div>
    {expanded && <div id="users-filters" className={styles.filters}>
      <div className={styles.filterField}><DSASelectField id="users-role-filter" label="Rol" ariaLabel="Filtrar por rol" value={filters.roleId} disabled={pending}
        placeholder="Todos los roles" options={roles.map(role => ({ value: role.id, label: role.name === "SUPER_ADMIN" ? "Superadmin" : role.name === "ADMIN" ? "Administrador" : role.name }))}
        onValueChange={roleId => onFiltersChange({ roleId, page: 0 })} /></div>
      <div className={styles.filterField}><DSASelectField id="users-state-filter" label="Estado" ariaLabel="Filtrar por estado" value={filters.active} disabled={pending}
        placeholder="Todos los estados" options={[{ value: "true", label: "Activo" }, { value: "false", label: "Inactivo" }]}
        onValueChange={active => onFiltersChange({ active, page: 0 })} /></div>
      <button className={styles.secondary} type="button" disabled={pending} onClick={() => { setSearch(""); onFiltersChange({ search: "", active: "", roleId: "", page: 0 }); }}>Limpiar filtros</button>
    </div>}
  </div>;
}
