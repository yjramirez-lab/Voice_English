"use client";
import React, { useMemo } from 'react';

const FILLER_WORDS = [
    'um', 'uh', 'like', 'you know', 'basically', 'literally',
    'i mean', 'actually', 'kind of', 'sort of', 'right', 'okay so',
    'so like', 'and uh', 'just', 'obviously'
];

interface EntonationHighlighterProps {
    text: string;
    className?: string;
}

interface TextSegment {
    text: string;
    isFiller: boolean;
    filler?: string;
}

export const EntonationHighlighter: React.FC<EntonationHighlighterProps> = ({ text, className = '' }) => {
    const { segments, fillerCount, uniqueFillers } = useMemo(() => {
        if (!text) return { segments: [], fillerCount: 0, uniqueFillers: [] };

        const escapedFillers = FILLER_WORDS
            .sort((a, b) => b.length - a.length) // longest first to match multi-word first
            .map(f => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

        const pattern = new RegExp(`\\b(${escapedFillers.join('|')})\\b`, 'gi');

        const segs: TextSegment[] = [];
        let lastIndex = 0;
        let match: RegExpExecArray | null;
        let count = 0;
        const found: Set<string> = new Set();

        while ((match = pattern.exec(text)) !== null) {
            if (match.index > lastIndex) {
                segs.push({ text: text.slice(lastIndex, match.index), isFiller: false });
            }
            segs.push({ text: match[0], isFiller: true, filler: match[0].toLowerCase() });
            found.add(match[0].toLowerCase());
            count++;
            lastIndex = match.index + match[0].length;
        }

        if (lastIndex < text.length) {
            segs.push({ text: text.slice(lastIndex), isFiller: false });
        }

        return { segments: segs, fillerCount: count, uniqueFillers: Array.from(found) };
    }, [text]);

    if (!text) return null;

    return (
        <div className={`space-y-3 ${className}`}>
            {/* Highlighted text */}
            <div className="text-sm leading-relaxed text-slate-300 p-4 bg-black/20 rounded-2xl border border-white/5">
                {segments.map((seg, i) =>
                    seg.isFiller ? (
                        <mark
                            key={i}
                            className="bg-orange-500/25 text-orange-300 rounded px-0.5 border-b border-orange-500/60 not-italic"
                            title={`Filler word: "${seg.filler}"`}
                        >
                            {seg.text}
                        </mark>
                    ) : (
                        <span key={i}>{seg.text}</span>
                    )
                )}
            </div>

            {/* Stats bar */}
            {fillerCount > 0 ? (
                <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/20 rounded-xl px-3 py-1.5">
                        <span className="material-symbols-outlined text-orange-400" style={{ fontSize: '14px' }}>warning</span>
                        <span className="text-[10px] font-black text-orange-400 uppercase tracking-widest">
                            {fillerCount} filler {fillerCount === 1 ? 'word' : 'words'}
                        </span>
                    </div>
                    {uniqueFillers.map(f => (
                        <span key={f} className="text-[9px] font-bold text-orange-500/70 bg-orange-500/8 border border-orange-500/15 rounded-lg px-2 py-1 uppercase tracking-widest">
                            &ldquo;{f}&rdquo;
                        </span>
                    ))}
                </div>
            ) : (
                <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-1.5 w-fit">
                    <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: '14px' }}>check_circle</span>
                    <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">No filler words detected</span>
                </div>
            )}
        </div>
    );
};
