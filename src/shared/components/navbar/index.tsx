import React from 'react'
import styles from "./navbar.module.css"
import Image from 'next/image'
import { DSABadgeProfile } from '..'

const Navbar = () => {
    return (
        <nav className={styles.container}>
            <div className={styles.sectionLogo}>
                <Image src={"/assets/img/logo-gobrecallao.png"} alt='Centro de Salud Acapulco' width={150} height={70} loading="lazy" />
                <div className={styles.sede}>
                    <p className={styles.titleSede}>Centro de Salud Acapulco</p>
                    <p className={styles.subtitleSede}>Laboratorio clínico</p>
                </div>
            </div>
            <DSABadgeProfile/>
        </nav>
    )
}

export default Navbar
