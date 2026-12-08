import type { ReactNode } from 'react'
import Link from 'next/link'
import styles from './link-item.module.css'

interface Props {
    label: string;
    href?: string;
    icon?: ReactNode;
    iconOnly?: boolean;
}

const LinkItem = ({ label, href, icon, iconOnly = false }: Props) => {
    const className = `${styles.container} ${iconOnly ? styles.iconOnly : ''}`
    const content = (
        <>
            {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
            <span className={iconOnly ? styles.visuallyHidden : styles.label}>{label}</span>
        </>
    )

    return href ? (
        <Link href={href} className={className}>{content}</Link>
    ) : (
        <span className={className}>{content}</span>
    )
}

export default LinkItem
