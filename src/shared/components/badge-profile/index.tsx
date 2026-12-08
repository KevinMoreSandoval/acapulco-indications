'use client'
import React, { useEffect, useRef, useState } from 'react'
import styles from "./badge-profile.module.css"
import { UserRoundArrowLeft } from 'lucide-react';
import { DSACardUsers } from '..';
const BadgeProfile = () => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: PointerEvent) => {
            if (
                event.target instanceof Node &&
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener('pointerdown', handleClickOutside);

        return () => {
            document.removeEventListener('pointerdown', handleClickOutside);
        };
    }, [isOpen]);
    return (
        <>
            <div
                ref={containerRef}
                onClick={() => setIsOpen(previous => !previous)}
                className={styles.container}>
                <UserRoundArrowLeft className={styles.icon} strokeWidth={1} />
                {isOpen && (<DSACardUsers />)}
            </div>
        </>

    )
}

export default BadgeProfile
