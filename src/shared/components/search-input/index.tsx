import React from 'react'
import styles from "./search-input.module.css"
import { Search } from 'lucide-react';

interface Props {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    ariaLabel?: string;
    className?: string;
    compact?: boolean;
}

const SearchInput = ({ placeholder, value, onChange, ariaLabel = "Buscar análisis, vacunas o perfiles", className = "", compact = false }: Props) => {
    return (
        <div className={`${styles.container} ${compact ? styles.compact : ""} ${className}`} data-expanded={compact && value ? "true" : undefined}>
            <Search
                size={20}
                strokeWidth={1.5}
                className={styles.icon}
                aria-hidden="true"
            />

            <input
                type="search"
                aria-label={ariaLabel}
                placeholder={placeholder}
                value={value}
                onChange={event => onChange(event.target.value)}
                className={styles.input}
            />
        </div>
    )
}

export default SearchInput
