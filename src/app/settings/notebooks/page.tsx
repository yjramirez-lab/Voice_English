"use client";

import React, { useState, useEffect } from 'react';
import { GlassCard } from '@/components/common/GlassCard';
import { useProfile } from '@/hooks/useProfile';
import { ENTERPRISE_PRIMES } from '@/config/primes';

export interface CorporateNotebook {
    id: string;
    title: string;
    industryPrimeLink?: string;
    sources: Array<{
        id: string;
        title: string;
        type: 'text' | 'url' | 'file';
        contentSnippet: string;
        status: 'indexed' | 'processing' | 'error';
    }>;
    lastSync: string;
}

export default function NotebookManagementPage() {
    const { profile, updateProfile } = useProfile();
    const [notebooks, setNotebooks] = useState<CorporateNotebook[]>([]);
    const [loading, setLoading] = useState(false);
    const [showAddSource, setShowAddSource] = useState<string | null>(null);
    const [sourceTitle, setSourceTitle] = useState('');
    const [sourceContent, setSourceContent] = useState('');

    // Load notebooks on mount
    useEffect(() => {
        loadNotebooks();
    }, []);

    const loadNotebooks = async () => {
        try {
            const res = await fetch('/api/notebook-sync');
            const data = await res.json();
            if (data.notebooks) {
                setNotebooks(data.notebooks);
            }
        } catch (error) {
            console.error('Failed to load notebooks:', error);
        }
    };

    const handleCreateNotebook = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/notebook-sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'create',
                    title: `Corporate Manual - ${new Date().toLocaleDateString()}`,
                    primeId: profile.contextPrime,
                }),
            });
            const data = await res.json();
            if (data.notebook) {
                setNotebooks([data.notebook, ...notebooks]);
                updateProfile({ corporateNotebookId: data.notebook.id });
            }
        } catch (error) {
            console.error('Failed to create notebook:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddSource = async (notebookId: string) => {
        if (!sourceTitle || !sourceContent) return;
        setLoading(true);
        try {
            const res = await fetch('/api/notebook-sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'addSource',
                    notebookId,
                    title: sourceTitle,
                    content: sourceContent,
                    type: 'text',
                }),
            });
            const data = await res.json();
            if (data.source) {
                setNotebooks(prev => prev.map(nb =>
                    nb.id === notebookId
                        ? {
                            ...nb, sources: [...nb.sources, data.source]
                        }
                        : nb
                ));
                setSourceTitle('');
                setSourceContent('');
                setShowAddSource(null);
            }
        } catch (error) {
            console.error('Failed to add source:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteNotebook = async (notebookId: string) => {
        try {
            await fetch('/api/notebook-sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'delete',
                    notebookId,
                }),
            });
            setNotebooks(prev => prev.filter(nb => nb.id !== notebookId));
        } catch (error) {
            console.error('Failed to delete notebook:', error);
        }
    };

    return (
        <div className="max-w-4xl mx-auto py-8 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-black uppercase italic tracking-tighter">
                        Master <span className="text-[#460df2]">Sync</span>
                    </h1>
                    <p className="text-slate-500 text-sm mt-1">Corporate Notebook Management</p>
                </div>
                <button
                    onClick={handleCreateNotebook}
                    disabled={loading}
                    className="px-6 py-3 bg-[#460df2] text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:brightness-110 transition-all disabled:opacity-50"
                >
                    Create Notebook
                </button>
            </div>

            {notebooks.length === 0 ? (
                <GlassCard className="p-12 text-center">
                    <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">sync_saved_locally</span>
                    <h3 className="text-xl font-black uppercase tracking-tight">No Notebooks Yet</h3>
                    <p className="text-slate-500 mt-2">Create your first corporate notebook to enable AI grounding</p>
                </GlassCard>
            ) : (
                <div className="space-y-4">
                    {notebooks.map((nb) => (
                        <GlassCard key={nb.id} className="p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-black uppercase italic">{nb.title}</h3>
                                    <p className="text-xs text-slate-500 mt-1">
                                        {nb.sources.length} sources • Last sync: {new Date(nb.lastSync).toLocaleDateString()}
                                    </p>
                                    {nb.industryPrimeLink && (
                                        <span className="inline-block mt-2 px-2 py-1 bg-[#460df2]/10 text-[#460df2] text-[10px] font-black uppercase tracking-widest rounded">
                                            {ENTERPRISE_PRIMES[nb.industryPrimeLink]?.label || nb.industryPrimeLink}
                                        </span>
                                    )}
                                </div>
                                <button
                                    onClick={() => handleDeleteNotebook(nb.id)}
                                    className="text-xs text-red-400 hover:text-red-300 font-bold uppercase tracking-wider"
                                >
                                    Delete
                                </button>
                            </div>

                            {nb.sources.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Sources</p>
                                    {nb.sources.map((src) => (
                                        <div key={src.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                                            <div>
                                                <p className="text-sm font-bold">{src.title}</p>
                                                <p className="text-xs text-slate-500">{src.contentSnippet}</p>
                                            </div>
                                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded ${src.status === 'indexed' ? 'bg-emerald-500/10 text-emerald-400' :
                                                src.status === 'processing' ? 'bg-amber-500/10 text-amber-400' :
                                                    'bg-red-500/10 text-red-400'
                                                }`}>
                                                {src.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <button
                                onClick={() => setShowAddSource(showAddSource === nb.id ? null : nb.id)}
                                className="mt-4 w-full py-2 border border-white/10 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-white/5 transition-all"
                            >
                                {showAddSource === nb.id ? 'Cancel' : 'Add Source'}
                            </button>

                            {showAddSource === nb.id && (
                                <div className="mt-4 space-y-3">
                                    <input
                                        type="text"
                                        value={sourceTitle}
                                        onChange={(e) => setSourceTitle(e.target.value)}
                                        placeholder="Source title"
                                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#460df2]/30"
                                    />
                                    <textarea
                                        value={sourceContent}
                                        onChange={(e) => setSourceContent(e.target.value)}
                                        placeholder="Content or policy text..."
                                        rows={4}
                                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#460df2]/30 resize-none"
                                    />
                                    <button
                                        onClick={() => handleAddSource(nb.id)}
                                        disabled={loading || !sourceTitle || !sourceContent}
                                        className="w-full py-2 bg-[#460df2] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:brightness-110 transition-all disabled:opacity-50"
                                    >
                                        Add Source
                                    </button>
                                </div>
                            )}
                        </GlassCard>
                    ))}
                </div>
            )}
        </div>
    );
}
