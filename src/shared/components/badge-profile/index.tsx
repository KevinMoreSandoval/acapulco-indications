'use client'
import React, { useEffect, useId, useRef, useState } from 'react'
import styles from "./badge-profile.module.css"
import { UserRoundArrowLeft } from 'lucide-react';
import CardUsers from '../card-users';
const BadgeProfile = () => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    useEffect(() => {
        if (!isOpen) return;

        const handleOutside = (event: PointerEvent | FocusEvent) => {
            if (
                event.target instanceof Node &&
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            setIsOpen(false);
            triggerRef.current?.focus();
        };
        document.addEventListener('pointerdown', handleOutside);
        document.addEventListener('focusin', handleOutside);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('pointerdown', handleOutside);
            document.removeEventListener('focusin', handleOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);
    return (
            <div
                ref={containerRef}
                className={styles.container}>
                <button ref={triggerRef} type="button" className={styles.trigger}
                    aria-label="Acceso para empresas" aria-expanded={isOpen} aria-controls={panelId}
                    onClick={() => setIsOpen(previous => !previous)}
                    onKeyDown={event => {
                        if (event.key !== 'ArrowDown') return;
                        event.preventDefault();
                        setIsOpen(true);
                        requestAnimationFrame(() => containerRef.current?.querySelector<HTMLAnchorElement>('a')?.focus());
                    }}>
                    <UserRoundArrowLeft className={styles.icon} strokeWidth={1.5} size={22} aria-hidden="true" />
                </button>
                {isOpen && <CardUsers id={panelId} onSelect={() => setIsOpen(false)} />}
            </div>

    )
}

export default BadgeProfile
