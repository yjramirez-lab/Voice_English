"use client";

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface SpatialContainerProps {
    children: React.ReactNode;
    className?: string;
}

/**
 * SpatialContainer: Orchestrates 3D perspective and entrance animations.
 */
export const SpatialContainer: React.FC<SpatialContainerProps> = ({ children, className = '' }) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!containerRef.current) return;

        // Entrance animation: items fly in from Z-space
        gsap.fromTo(
            containerRef.current.children,
            {
                opacity: 0,
                z: -100,
                rotateX: 10,
                scale: 0.95
            },
            {
                opacity: 1,
                z: 0,
                rotateX: 0,
                scale: 1,
                duration: 1.2,
                stagger: 0.1,
                ease: "expo.out"
            }
        );
    }, []);

    return (
        <div
            ref={containerRef}
            className={`spatial-root w-full h-full flex ${className}`}
        >
            {children}
        </div>
    );
};
