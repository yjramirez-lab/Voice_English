"use client";

import React, { useRef, useState } from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string;
    hover?: boolean;
    spatial?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
    children,
    className = '',
    hover = true,
    spatial = true
}) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const [isHovered, setIsHovered] = useState(false);

    // Disabled 3D tilt logic to prevent learner confusion (Spatial UI Refinement)
    /*
    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!spatial || !cardRef.current) return;

        const rect = cardRef.current.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const tiltX = (e.clientY - centerY) / (rect.height / 2) * -10;
        const tiltY = (e.clientX - centerX) / (rect.width / 2) * 10;

        setTilt({ x: tiltX, y: tiltY });
    };
    */

    const handleMouseLeave = () => {
        setIsHovered(false);
    };

    return (
        <div
            ref={cardRef}
            // onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={handleMouseLeave}
            className={`wizard-glass rounded-3xl p-6 transition-all duration-200 ease-out relative overflow-hidden ${hover ? 'wizard-card-hover' : ''} ${className}`}
            style={{
                // transform: spatial ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(1.02, 1.02, 1.02)` : undefined,
                transformStyle: 'preserve-3d',
            }}
        >
            {/* Design Spell: Subtle Static Reflection */}
            {spatial && isHovered && (
                <div
                    className="absolute inset-0 pointer-events-none opacity-20 bg-gradient-to-tr from-white/0 via-white/10 to-white/0"
                />
            )}

            <div style={{ transform: spatial ? 'translateZ(20px)' : undefined }}>
                {children}
            </div>
        </div>
    );
};
