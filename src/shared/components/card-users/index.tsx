import React from 'react'
import styles from "./card-users.module.css"
import { ArrowRight, BuildingComplex } from 'lucide-react';
import Link from 'next/link';


const CardUsers = ({ id, onSelect }: { id?: string; onSelect?: () => void }) => {
  return (
    <nav id={id} className={styles.container} aria-label="Opciones de acceso">
      <p className={styles.subtitle}>Inicia sesión como:</p>
      <Link href="/login" className={styles.item} onClick={onSelect}>
        <span className={styles.itemIcon}><BuildingComplex size={22} aria-hidden="true" /></span>
        <span className={styles.copy}><span className={styles.label}>Empresa</span><span className={styles.description}>Accede al panel de administración</span></span>
        <ArrowRight className={styles.arrow} size={17} aria-hidden="true" />
      </Link>
    </nav>
  )
}

export default CardUsers
