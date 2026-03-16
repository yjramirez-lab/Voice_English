"use client";

import React, { useMemo } from 'react';

interface SpiderChartProps {
    data: Record<string, number>;
    size?: number;
    className?: string;
    color?: string;
}

/**
 * SpiderChart: Dynamic Radar chart for visualising multi-dimensional performance.
 */
export const SpiderChart: React.FC<SpiderChartProps> = ({
    data,
    size = 300,
    className = '',
    color = '#460df2'
}) => {
    const keys = Object.keys(data);
    const levels = 5;
    const radius = (size - 60) / 2;
    const center = size / 2;

    // Calculate coordinates for each point
    const points = useMemo(() => {
        return keys.map((key, i) => {
            const angle = (Math.PI * 2 * i) / keys.length - Math.PI / 2;
            const value = data[key] / 100;
            const x = center + radius * value * Math.cos(angle);
            const y = center + radius * value * Math.sin(angle);
            return { x, y, key };
        });
    }, [data, keys, radius, center]);

    const polygonPath = points.map(p => `${p.x},${p.y}`).join(' ');

    return (
        <div className={`relative flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
            <svg width={size} height={size} className="overflow-visible">
                {/* Background Hexagons/Levels */}
                {[...Array(levels)].map((_, i) => {
                    const r = (radius / levels) * (i + 1);
                    const levelPoints = keys.map((_, j) => {
                        const angle = (Math.PI * 2 * j) / keys.length - Math.PI / 2;
                        return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
                    }).join(' ');

                    return (
                        <polygon
                            key={i}
                            points={levelPoints}
                            fill="none"
                            stroke="white"
                            strokeOpacity="0.05"
                            strokeWidth="1"
                        />
                    );
                })}

                {/* Axis lines */}
                {points.map((p, i) => {
                    const angle = (Math.PI * 2 * i) / keys.length - Math.PI / 2;
                    const x = center + radius * Math.cos(angle);
                    const y = center + radius * Math.sin(angle);
                    return (
                        <line
                            key={i}
                            x1={center} y1={center} x2={x} y2={y}
                            stroke="white" strokeOpacity="0.1"
                        />
                    );
                })}

                {/* Data area */}
                <polygon
                    points={polygonPath}
                    fill={color}
                    fillOpacity="0.2"
                    stroke={color}
                    strokeWidth="2"
                    className="transition-all duration-700 ease-in-out"
                />

                {/* Point markers */}
                {points.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="3" fill={color} />
                ))}

                {/* Labels */}
                {points.map((p, i) => {
                    const angle = (Math.PI * 2 * i) / keys.length - Math.PI / 2;
                    const lx = center + (radius + 20) * Math.cos(angle);
                    const ly = center + (radius + 20) * Math.sin(angle);

                    // Truncate long keys for mobile/small view
                    const displayKey = p.key.length > 12 ? p.key.substring(0, 10) + '...' : p.key;

                    return (
                        <text
                            key={i}
                            x={lx} y={ly}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#94a3b8"
                            fontSize="8"
                            fontWeight="900"
                            className="uppercase tracking-tighter"
                        >
                            {displayKey}
                        </text>
                    );
                })}
            </svg>
        </div>
    );
};
