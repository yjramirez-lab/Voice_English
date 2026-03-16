"use client";
import React from 'react';
import Link from 'next/link';
import { useProfile } from '@/hooks/useProfile';
import { usePathname } from 'next/navigation';
import { useVoice } from '@/hooks/useVoice';
import { ENTERPRISE_PRIMES } from '@/config/primes';

interface ShellProps {
    children: React.ReactNode;
}

export const Shell: React.FC<ShellProps> = ({ children }) => {
    const { profile, updateProfile } = useProfile();
    const { isActive, isListening, isSpeaking } = useVoice();
    const pathname = usePathname();

    const coreNav = [
        { href: '/', label: 'Dashboard', icon: 'dashboard' },
        { href: '/onboarding', label: 'My Path', icon: 'route' },
        { href: '/simulation', label: 'Practice Hub', icon: 'hub' },
        { href: '/analysis', label: 'Analytics', icon: 'monitoring' },
        { href: '/coach', label: 'AI Coach', icon: 'psychology' },
        { href: '/weekly-boss', label: 'Weekly Boss', icon: 'military_tech' },
        { href: '/roleplay', label: 'Smart Roleplay', icon: 'videocam' },
    ];

    const trainingNav = [
        { href: '/nds', label: 'NDS Shadowing', icon: 'graphic_eq' },
        { href: '/hpas', label: 'Adversarial', icon: 'psychology_alt' },
        { href: '/written', label: 'Written Comms', icon: 'mail' },
        { href: '/fundamentals', label: 'Fundamentals', icon: 'menu_book' },
    ];

    const eliteNav = [
        { href: '/challenge', label: 'Weekly Challenge', icon: 'emoji_events' },
    ];

    return (
        <div className="flex min-h-screen bg-[#0c0916] text-slate-100 font-sans selection:bg-primary/30">

            {/* ── SIDEBAR ── */}
            <aside className="w-64 shrink-0 border-r border-white/5 bg-black/30 backdrop-blur-2xl sticky top-0 h-screen flex flex-col p-6 z-30">
                <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none rounded-none" />

                {/* Logo */}
                <div className="flex items-center gap-3 mb-10 relative z-10">
                    <div className="size-10 bg-primary rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(70,13,242,0.4)] hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-white" style={{ fontSize: '20px' }}>bolt</span>
                    </div>
                    <div>
                        <h1 className="font-black tracking-tighter text-xl italic uppercase leading-none">Fluidez</h1>
                        <p className="text-[8px] font-black text-primary uppercase tracking-[0.3em]">Profesional</p>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-1 relative z-10 overflow-y-auto custom-scrollbar -mr-2 pr-2">
                    {coreNav.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all duration-300 group ${isActive
                                    ? 'bg-primary/15 border border-primary/30 text-white'
                                    : 'text-slate-500 hover:text-white hover:bg-white/5 border border-transparent'
                                    }`}
                            >
                                <span
                                    className={`material-symbols-outlined shrink-0 ${isActive ? 'text-primary' : 'text-slate-500 group-hover:text-primary'}`}
                                    style={{ fontSize: '18px' }}
                                >
                                    {item.icon}
                                </span>
                                <span className={`text-xs font-bold uppercase tracking-widest ${isActive ? 'text-white' : ''}`}>
                                    {item.label}
                                </span>
                                {isActive && <div className="ml-auto size-1.5 rounded-full bg-primary shadow-[0_0_6px_#460df2]" />}
                            </Link>
                        );
                    })}

                    {/* Training Modules divider */}
                    <div className="pt-4 pb-1 px-1">
                        <p className="text-[8px] font-black text-slate-700 uppercase tracking-[.3em]">Training Modules</p>
                    </div>

                    {trainingNav.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all duration-300 group ${isActive
                                    ? 'bg-accent/10 border border-accent/25 text-white'
                                    : 'text-slate-600 hover:text-white hover:bg-white/5 border border-transparent'
                                    }`}
                            >
                                <span
                                    className={`material-symbols-outlined shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-600 group-hover:text-emerald-400'}`}
                                    style={{ fontSize: '17px' }}
                                >
                                    {item.icon}
                                </span>
                                <span className={`text-xs font-bold uppercase tracking-widest ${isActive ? 'text-white' : ''}`}>
                                    {item.label}
                                </span>
                                {isActive && <div className="ml-auto size-1.5 rounded-full bg-emerald-400" />}
                            </Link>
                        );
                    })}

                    {/* Master Sync link */}
                    <Link
                        href="/settings/notebooks"
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all duration-300 group ${pathname === '/settings/notebooks'
                            ? 'bg-sky-500/10 border border-sky-500/25 text-white'
                            : 'text-slate-600 hover:text-white hover:bg-white/5 border border-transparent'
                            }`}
                    >
                        <span className={`material-symbols-outlined shrink-0 ${pathname === '/settings/notebooks' ? 'text-sky-400' : 'text-slate-600 group-hover:text-sky-400'}`} style={{ fontSize: '17px' }}>
                            sync_saved_locally
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest">Master Sync</span>
                        {pathname === '/settings/notebooks' && <div className="ml-auto size-1.5 rounded-full bg-sky-400" />}
                    </Link>

                    {/* Elite Events divider */}
                    <div className="pt-4 pb-1 px-1">
                        <p className="text-[8px] font-black text-amber-700/60 uppercase tracking-[.3em]">Elite Events</p>
                    </div>

                    {eliteNav.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all duration-300 group ${isActive
                                    ? 'bg-amber-500/10 border border-amber-500/25 text-white'
                                    : 'text-slate-600 hover:text-amber-400 hover:bg-amber-500/5 border border-transparent'
                                    }`}
                            >
                                <span
                                    className={`material-symbols-outlined shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-600 group-hover:text-amber-400'}`}
                                    style={{ fontSize: '17px' }}
                                >
                                    {item.icon}
                                </span>
                                <span className={`text-xs font-bold uppercase tracking-widest ${isActive ? 'text-amber-300' : ''}`}>
                                    {item.label}
                                </span>
                                {isActive && <div className="ml-auto size-1.5 rounded-full bg-amber-400" />}
                            </Link>
                        );
                    })}
                </nav>

                {/* ── VOICE HUB STATUS ── */}
                <div className="px-1 py-4 border-t border-white/5 mt-4">
                    <div className="flex items-center justify-between mb-3 px-2">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Voice Hub</span>
                        <div className={`size-2 rounded-full ${isActive ? 'bg-accent animate-pulse shadow-[0_0_8px_#10b981]' : 'bg-slate-700'}`} />
                    </div>

                    <div className={`p-3 rounded-2xl border transition-all duration-500 ${isActive ? 'bg-accent/5 border-accent/20' : 'bg-white/3 border-white/5 opacity-50'}`}>
                        <div className="flex items-center gap-3">
                            <div className={`size-8 rounded-lg flex items-center justify-center transition-colors ${isListening ? 'bg-accent text-white' :
                                isSpeaking ? 'bg-primary text-white' :
                                    'bg-white/5 text-slate-600'
                                }`}>
                                <span className="material-symbols-outlined text-sm">
                                    {isListening ? 'graphic_eq' : isSpeaking ? 'volume_up' : 'mic_none'}
                                </span>
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                                    {isActive ? (isListening ? 'Listening' : isSpeaking ? 'Speaking' : 'System Ready') : 'Offline'}
                                </p>
                                <p className="text-[7px] text-slate-600 font-bold uppercase tracking-tight truncate">
                                    {isActive ? 'Hands-free OS Active' : 'Initialize simulation to start'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* User Badge & Growth HUD */}
                <div className="mt-auto pt-6 border-t border-white/5 relative z-10 space-y-4">
                    {/* Growth Meter */}
                    <div className="bg-white/3 border border-white/5 rounded-2xl p-4">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest">Growth Index</span>
                            <span className="text-[10px] font-black text-accent">{useProfile().fluidezIndex}%</span>
                        </div>
                        <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                            <div className="bg-accent h-full transition-all duration-1000" style={{ width: `${useProfile().fluidezIndex}%` }} />
                        </div>
                    </div>

                    <div className="flex gap-3 items-center group cursor-pointer">
                        <div className="size-10 rounded-xl bg-gradient-to-tr from-primary to-accent p-0.5 shadow-lg group-hover:rotate-6 transition-transform shrink-0">
                            <div className="size-full rounded-[10px] bg-[#0c0916] flex items-center justify-center font-black text-[10px]">VP</div>
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 group-hover:text-white transition-colors">Executive Pro</p>
                            <p className="text-[8px] text-primary font-black uppercase tracking-[0.4em] mt-0.5">Tier 12 Cluster</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* ── MAIN CONTENT ── */}
            <div className="flex-1 flex flex-col min-w-0">

                {/* Header */}
                <header className="h-16 border-b border-white/5 bg-[#0c0916]/70 backdrop-blur-xl sticky top-0 z-20 px-8 flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-6">
                        {/* Context Prime Selector */}
                        <div className="flex items-center gap-2">
                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Active Prime</span>
                            <div className="flex items-center gap-1 bg-black/60 p-1 rounded-2xl border border-white/5">
                                {Object.values(ENTERPRISE_PRIMES).map((prime) => {
                                    const isSelected = profile.contextPrime === prime.id;
                                    return (
                                        <button
                                            key={prime.id}
                                            onClick={() => updateProfile({ contextPrime: prime.id })}
                                            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-2 group ${isSelected
                                                ? 'bg-accent/10 border border-accent/30 text-accent shadow-lg shadow-accent/10'
                                                : 'text-slate-600 hover:text-slate-400 border border-transparent hover:bg-white/5'
                                                }`}
                                            title={prime.description}
                                        >
                                            <span className={`material-symbols-outlined text-[16px] ${isSelected ? 'text-accent' : 'text-slate-600 group-hover:text-slate-400'}`}>
                                                {prime.icon}
                                            </span>
                                            <span className={`text-[9px] font-black uppercase tracking-widest hidden xl:inline-block`}>
                                                {prime.label}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Difficulty Switch */}
                        <div className="flex items-center gap-1 bg-black/60 p-1 rounded-2xl border border-white/5">
                            {(['Easy', 'Normal', 'Stress'] as const).map((mode) => (
                                <button
                                    key={mode}
                                    onClick={() => updateProfile({ difficulty: mode })}
                                    className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${profile.difficulty === mode
                                        ? mode === 'Stress'
                                            ? 'bg-red-500 text-white shadow-xl shadow-red-500/20'
                                            : mode === 'Easy'
                                                ? 'bg-accent text-white shadow-xl shadow-accent/20'
                                                : 'bg-primary text-white shadow-xl shadow-primary/20'
                                        : 'text-slate-600 hover:text-slate-400'
                                        }`}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Right side */}
                    <div className="flex items-center gap-4">
                        <div className="flex flex-col items-end">
                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest leading-none">MRI Index</span>
                            <span className="text-base font-black text-primary leading-tight">{profile.mri || '842'}</span>
                        </div>
                        <div className="h-6 w-px bg-white/5" />
                        <button className="size-9 rounded-full bg-white/5 border border-white/5 hover:bg-white/10 transition-colors flex items-center justify-center relative">
                            <span className="material-symbols-outlined text-slate-400" style={{ fontSize: '18px' }}>notifications</span>
                            <span className="absolute top-1.5 right-1.5 size-1.5 bg-accent rounded-full border border-[#0c0916]" />
                        </button>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 p-8 overflow-auto custom-scrollbar">
                    {children}
                </main>
            </div>
        </div>
    );
};
