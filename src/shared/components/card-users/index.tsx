import React from 'react'
import styles from "./card-users.module.css"
import { BuildingComplex } from 'lucide-react';
import Link from 'next/link';


const CardUsers = () => {
  return (
    <div className={styles.container}>
      <h5 className={styles.subtitle}>Inicia sesión como:</h5>
      <Link href="/login" className={styles.item}>
        <BuildingComplex />
        <p>Empresa</p>
      </Link>
    </div>
  )
}

export default CardUsers
