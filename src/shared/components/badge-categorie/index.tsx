import React from 'react'
import { LucideIcon } from 'lucide-react';
import styles from "./badge-categorie.module.css"
interface Props {
  icon: LucideIcon;
  label: string;
  color?: string;
  background?: string;
  active?: boolean;
  iconOnly?: boolean;
  onClick?: () => void;
}

const BadgeCategorie = ({ icon: Icon,
  label,
  color = '#0088ff',
  background = '#eff6ff',
  active = false,
  iconOnly = false,
  onClick, }: Props) => {
  return (
    <button
      type="button"
      className={`${styles.badge} ${active ? styles.active : ''}`}
      style={{ color, '--category-background': background } as React.CSSProperties}
      aria-label={iconOnly ? label : undefined}
      aria-pressed={active}
      onClick={onClick}
    >
      <Icon size={18} strokeWidth={1.5} />
      {!iconOnly && <span className={styles.label}>{label}</span>}
    </button>
  )
}

export default BadgeCategorie
