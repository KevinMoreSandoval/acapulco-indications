import React from 'react'
import styles from "./search-input.module.css"
import { Search } from 'lucide-react';

interface Props {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    ariaLabel?: string;
    className?: string;
}

const SearchInput = ({ placeholder, value, onChange, ariaLabel = "Buscar análisis, vacunas o perfiles", className = "" }: Props) => {
    return (
        <div className={`${styles.container} ${className}`}>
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
