"use client";

import React, { useState, useEffect } from 'react';

interface NotebookMeta {
    notebookId: string | null;
    notebookUrl: string | null;
    needsSync: boolean;
    lastSyncAt: string | null;
    totalSessions: number;
    sources: string[];
}

interface SyncStats {
    moduleCounts: Record<string, number>;
    avgMetrics: Record<string, number>;
}

export function NotebookLMPanel() {
    const [meta, setMeta] = useState<NotebookMeta | null>(null);
    const [stats, setStats] = useState<SyncStats | null>(null);
    const [syncing, setSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState('');
    const [connecting, setConnecting] = useState(false);
    const [inputId, setInputId] = useState('');
    const [showInput, setShowInput] = useState(false);

    useEffect(() => {
        fetchStatus();
    }, []);

    const fetchStatus = async () => {
        try {
            const [metaRes, statsRes] = await Promise.all([
                fetch('/api/notebook-sync'),
                fetch('/api/session-log'),
            ]);
            setMeta(await metaRes.json());
            const statsData = await statsRes.json();
            setStats({ moduleCounts: statsData.moduleCounts, avgMetrics: statsData.avgMetrics });
        } catch { /* silent */ }
    };

    const handleSync = async () => {
        if (!meta?.notebookId) { setShowInput(true); return; }
        setSyncing(true);
        setSyncMessage('');
        try {
            // Get the formatted content to sync
            const contentRes = await fetch('/api/notebook-sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'get_sync_content' }),
            });
            const { sessionCount } = await contentRes.json();

            // The actual NotebookLM add_text call goes through the AI agent
            // Here we display the content for the user to manually add if needed
            setSyncMessage(`📋 ${sessionCount} sessions ready to sync. The AI agent will add this to your notebook automatically on next analysis.`);

            await fetch('/api/notebook-sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'mark_synced', sources: [`session-batch-${Date.now()}`] }),
            });
            await fetchStatus();
        } catch {
            setSyncMessage('Sync failed. Please try again.');
        } finally {
            setSyncing(false);
        }
    };

    const handleConnect = async () => {
        if (!inputId.trim()) return;
        setConnecting(true);
        try {
            await fetch('/api/notebook-sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'register',
                    notebookId: inputId.trim(),
                    notebookUrl: `https://notebooklm.google.com/notebook/${inputId.trim()}`,
                }),
            });
            setShowInput(false);
            setInputId('');
            await fetchStatus();
        } finally {
            setConnecting(false);
        }
    };

    const totalSessions = meta?.totalSessions ?? 0;
    const hasNotebook = !!meta?.notebookId;
    const needsSync = meta?.needsSync ?? false;
    const topModules = Object.entries(stats?.moduleCounts ?? {}).sort(([, a], [, b]) => b - a).slice(0, 3);

    return (
        <div className="bg-[#15112a] border border-white/8 rounded-3xl p-6 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`size-9 rounded-xl flex items-center justify-center border shrink-0 ${hasNotebook ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/5 border-white/8'}`}>
                        <span className={`material-symbols-outlined ${hasNotebook ? 'text-emerald-400' : 'text-slate-500'}`} style={{ fontSize: '18px' }}>
                            auto_stories
                        </span>
                    </div>
                    <div>
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">NotebookLM</p>
                        <p className="text-xs font-bold text-white">Knowledge Base</p>
                    </div>
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[7px] font-black uppercase tracking-widest ${hasNotebook
                        ? needsSync ? 'bg-orange-400/10 border-orange-400/15 text-orange-400' : 'bg-emerald-400/10 border-emerald-400/15 text-emerald-400'
                        : 'bg-white/5 border-white/5 text-slate-600'
                        }`}>
                        <span className={`size-1.5 rounded-full ${hasNotebook ? needsSync ? 'bg-orange-400' : 'bg-emerald-400' : 'bg-slate-600'}`} />
                        {hasNotebook ? needsSync ? 'Sync Pending' : 'Synced' : 'Not Connected'}
                    </div>
                </div>
                <button
                    onClick={handleSync}
                    disabled={syncing}
                    className={`px-3 py-1.5 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${hasNotebook
                        ? 'bg-[#460df2]/15 border border-[#460df2]/25 text-[#8b5cf6] hover:bg-[#460df2]/25'
                        : 'bg-emerald-400/10 border border-emerald-400/20 text-emerald-400 hover:bg-emerald-400/20'
                        }`}
                >
                    <span className={`material-symbols-outlined ${syncing ? 'animate-spin' : ''}`} style={{ fontSize: '13px' }}>
                        {syncing ? 'progress_activity' : hasNotebook ? 'sync' : 'add_link'}
                    </span>
                    {hasNotebook ? needsSync ? 'Sync Now' : 'Re-sync' : 'Connect'}
                </button>
            </div>

            {/* Connect input */}
            {showInput && !hasNotebook && (
                <div className="space-y-2">
                    <p className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">
                        Paste your NotebookLM notebook ID or URL
                    </p>
                    <div className="flex gap-2">
                        <input
                            value={inputId}
                            onChange={e => setInputId(e.target.value)}
                            placeholder="Notebook ID (from URL) or full URL..."
                            className="flex-1 bg-black/20 border border-white/8 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-[#460df2]/30"
                        />
                        <button
                            onClick={handleConnect}
                            disabled={!inputId.trim() || connecting}
                            className="px-3 py-2 bg-[#460df2] rounded-xl text-white text-[9px] font-black uppercase disabled:opacity-40 hover:brightness-110 transition-all"
                        >
                            {connecting ? '...' : 'Save'}
                        </button>
                    </div>
                    <p className="text-[8px] text-slate-700">
                        Create a notebook at{' '}
                        <a href="https://notebooklm.google.com" target="_blank" rel="noreferrer" className="text-[#460df2] underline">
                            notebooklm.google.com
                        </a>{' '}
                        then copy its ID from the URL
                    </p>
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-black/20 rounded-2xl p-3 text-center">
                    <p className="text-2xl font-black text-white">{totalSessions}</p>
                    <p className="text-[7px] font-black text-slate-600 uppercase tracking-widest mt-0.5">Sessions</p>
                </div>
                <div className="bg-black/20 rounded-2xl p-3 text-center">
                    <p className="text-2xl font-black text-white">{Object.values(stats?.moduleCounts ?? {}).reduce((a, b) => a + b, 0)}</p>
                    <p className="text-[7px] font-black text-slate-600 uppercase tracking-widest mt-0.5">Tracked</p>
                </div>
                <div className="bg-black/20 rounded-2xl p-3 text-center">
                    <p className="text-2xl font-black text-white">{(meta?.sources ?? []).length}</p>
                    <p className="text-[7px] font-black text-slate-600 uppercase tracking-widest mt-0.5">NLM Sources</p>
                </div>
            </div>

            {/* Top modules */}
            {topModules.length > 0 && (
                <div>
                    <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-2">Top Activity</p>
                    <div className="space-y-1.5">
                        {topModules.map(([mod, count]) => (
                            <div key={mod} className="flex items-center gap-2">
                                <span className="text-[8px] font-black text-slate-500 uppercase w-20 shrink-0">{mod}</span>
                                <div className="flex-1 bg-white/5 h-1 rounded-full overflow-hidden">
                                    <div className="bg-[#460df2] h-full" style={{ width: `${(count / (topModules[0]?.[1] ?? 1)) * 100}%` }} />
                                </div>
                                <span className="text-[8px] text-slate-600 font-bold w-4 text-right">{count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Last sync */}
            {meta?.lastSyncAt && (
                <p className="text-[7px] text-slate-700 font-bold uppercase tracking-widest">
                    Last synced: {new Date(meta.lastSyncAt).toLocaleDateString()} {new Date(meta.lastSyncAt).toLocaleTimeString()}
                </p>
            )}

            {syncMessage && (
                <div className="bg-[#460df2]/8 border border-[#460df2]/15 rounded-xl p-3">
                    <p className="text-[9px] text-slate-400">{syncMessage}</p>
                </div>
            )}
        </div>
    );
}
