"use client";

import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useProfile } from '@/hooks/useProfile';
import Link from 'next/link';

export default function DashboardPage() {
  const { profile, stats } = useProfile();
  const containerRef = useRef<HTMLDivElement>(null);

  const dynamicGoals = [
    { label: "Daily Sims", val: stats.dailySims, target: stats.dailySimsTarget, icon: "hub", unit: "done" },
    { label: "Neural Flow", val: stats.neuralFlow, target: stats.neuralFlowTarget, icon: "psychology", unit: "min" },
    { label: "Boss Review", val: stats.bossReview, target: stats.bossReviewTarget, icon: "military_tech", unit: "done" },
  ];

  useEffect(() => {
    if (!containerRef.current) return;
    // ONLY animate Y position — never opacity, which causes the dark flash
    gsap.from(containerRef.current.querySelectorAll('.animate-card'), {
      y: 20,
      duration: 0.7,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "transform"
    });
  }, []);

  return (
    <div ref={containerRef} className="space-y-6">

      {/* ── TODAY'S OBJECTIVE ── */}
      <div className="animate-card flex flex-col gap-6">
        <Link href="/simulation" className="block group">
          <div className="bg-gradient-to-r from-[#460df2] to-indigo-500 rounded-3xl p-6 text-white shadow-2xl shadow-[#460df2]/30 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative cursor-pointer hover:shadow-[#460df2]/50 transition-all duration-500 group-hover:scale-[1.01]">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 pointer-events-none" />
            <div className="flex items-center gap-5 relative z-10">
              <div className="size-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/30">
                <span className="material-symbols-outlined text-3xl">target</span>
              </div>
              <div>
                <h3 className="text-xl font-black italic uppercase tracking-tight">Today&apos;s Objective</h3>
                <p className="text-white/80 text-sm mt-1">Master <span className="font-bold underline underline-offset-4 decoration-white/40">&quot;Tactful Disagreement&quot;</span> in Stakeholder Negotiation.</p>
                <p className="text-white/50 text-[10px] mt-1 uppercase tracking-widest">→ Click to open active session in Practice Hub</p>
              </div>
            </div>
            <div className="flex items-center gap-4 w-full md:w-auto relative z-10">
              <div className="flex-1 md:w-48 bg-white/20 h-2 rounded-full overflow-hidden">
                <div className="bg-white h-full w-1/3 shadow-[0_0_10px_white]" />
              </div>
              <span className="font-black text-xs whitespace-nowrap uppercase tracking-widest">33%</span>
              <button className="px-6 py-2 bg-white text-[#460df2] rounded-xl font-black text-[10px] uppercase tracking-widest hover:brightness-110 transition-all group-hover:shadow-xl">
                Resume Path
              </button>
            </div>
          </div>
        </Link>

        {/* ── AI COACH ALERT loop helper ── */}
        {stats.totalSessions > 0 && (
          <div className="bg-white/5 border border-cyan-500/30 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden group hover:border-cyan-500/50 transition-all duration-500">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-3xl -mr-16 -mt-16 group-hover:bg-cyan-500/20 transition-all"></div>
            <div className="flex items-center gap-5 relative z-10">
              <div className="size-12 bg-cyan-500/10 rounded-2xl flex items-center justify-center border border-cyan-500/20">
                <span className="material-symbols-outlined text-cyan-400">psychology</span>
              </div>
              <div>
                <h4 className="text-sm font-black text-cyan-400 uppercase tracking-widest">AI Coach Insight</h4>
                <p className="text-white/60 text-xs mt-0.5 font-light">We detected <span className="text-white font-medium">3 pragmatic weak spots</span> in your recent sessions. address them now to boost MRI.</p>
              </div>
            </div>
            <Link href="/coach">
              <button className="px-8 py-3 bg-cyan-500 text-black rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-cyan-400 transition-all shadow-lg shadow-cyan-500/20 relative z-10">
                Launch Coach Audit
              </button>
            </Link>
          </div>
        )}
      </div>

      {/* ── KPI GRID ── */}
      <div className="animate-card grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { label: 'MRI Index', value: profile.mri || '84.2', sub: stats.mriTrend, subColor: 'text-emerald-400', icon: 'analytics', iconColor: 'text-[#460df2]' },
          { label: 'CEFR Rank', value: profile.cefr || 'B2', sub: 'Strategic Proficiency', subColor: 'text-emerald-400', icon: 'military_tech', iconColor: 'text-emerald-400' },
          { label: 'Global XP', value: `${(stats.xp / 1000).toFixed(1)}k`, sub: `${stats.xpProgress}% to next tier`, subColor: 'text-orange-400', icon: 'bolt', iconColor: 'text-orange-400' },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#1a1330] border border-white/10 rounded-3xl p-6 flex flex-col gap-3">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{kpi.label}</span>
              <span className={`material-symbols-outlined ${kpi.iconColor}`} style={{ fontSize: '20px' }}>{kpi.icon}</span>
            </div>
            <p className="text-4xl font-black text-white">{kpi.value}</p>
            <p className={`text-[10px] font-bold uppercase tracking-widest ${kpi.subColor}`}>{kpi.sub}</p>

            {kpi.label === 'Global XP' && (
              <div className="mt-auto pt-2">
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-400 rounded-full" style={{ width: `${stats.xpProgress}%` }} />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ── DAILY GOALS ── */}
      <div className="animate-card bg-[#15112a] border border-white/10 rounded-3xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h4 className="font-black text-lg italic uppercase tracking-tight text-white">Daily Goals</h4>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-0.5">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-4 py-2">
            <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: '16px' }}>local_fire_department</span>
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">3 Day Streak</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {dynamicGoals.map((goal) => {
            const pct = Math.round((goal.val / goal.target) * 100);
            const done = goal.val >= goal.target;
            return (
              <div key={goal.label} className={`p-5 rounded-2xl border transition-all ${done ? 'border-emerald-500/30 bg-emerald-500/8' : 'border-white/8 bg-white/3'}`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className={`size-10 rounded-xl flex items-center justify-center ${done ? 'bg-emerald-500/15' : 'bg-white/5'}`}>
                    <span className={`material-symbols-outlined ${done ? 'text-emerald-400' : 'text-slate-400'}`} style={{ fontSize: '18px' }}>{goal.icon}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{goal.label}</p>
                    <p className={`text-xl font-black mt-0.5 ${done ? 'text-emerald-400' : 'text-white'}`}>
                      {goal.val || 0}<span className="text-xs text-slate-600 font-bold ml-1">/ {goal.target}</span>
                    </p>
                  </div>
                  {done && <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: '18px' }}>check_circle</span>}
                </div>
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${done ? 'bg-emerald-500' : 'bg-[#460df2]'}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mt-1.5">{pct}% complete</p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4">
          <Link href="/simulation">
            <button className="w-full py-3 bg-[#460df2]/15 border border-[#460df2]/25 rounded-2xl text-[10px] font-black uppercase tracking-widest text-[#8b5cf6] hover:bg-[#460df2]/25 transition-all flex items-center justify-center gap-2">
              <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>hub</span>
              Start Simulation
            </button>
          </Link>
          <Link href="/challenge">
            <button className="w-full py-3 bg-white/4 border border-white/8 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-white/8 transition-all flex items-center justify-center gap-2">
              <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>military_tech</span>
              Weekly Boss
            </button>
          </Link>
        </div>
      </div>

      {/* ── BOTTOM GRID ── */}
      <div className="animate-card grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CEFR Mastery */}
        <div className="bg-[#15112a] border border-white/10 rounded-3xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-black text-lg italic uppercase tracking-tight text-white">CEFR Mastery</h4>
              <p className="text-[10px] text-[#460df2] font-black uppercase tracking-widest mt-0.5">Skill Breakdown</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-black text-[#460df2] tracking-tighter italic">B2+ <span className="text-sm font-medium text-slate-500 ml-1">65%</span></div>
              <p className="text-[9px] uppercase font-black text-slate-600 tracking-[.2em]">Advanced Professional</p>
            </div>
          </div>
          <div className="space-y-4">
            {[
              { label: 'Speaking', val: 78 },
              { label: 'Writing', val: 52 },
              { label: 'Listening', val: 84 },
              { label: 'Pragmatics', val: 46 }
            ].map((skill) => (
              <div key={skill.label}>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1.5">
                  <span className="text-slate-500">{skill.label}</span>
                  <span className="text-[#460df2]">{skill.val}%</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-[#460df2] rounded-full" style={{ width: `${skill.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cognitive Latency */}
        <div className="bg-[#15112a] border border-white/10 rounded-3xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-black text-lg italic uppercase tracking-tight text-white">Cognitive Latency</h4>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-0.5">Response dynamics</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black text-[#460df2] italic">{stats.avgLatency}ms</div>
              <div className={`text-[10px] font-bold uppercase tracking-widest ${stats.avgLatency < 180 ? 'text-emerald-400' : 'text-orange-400'}`}>
                {stats.avgLatency < 180 ? 'Optimal Zone' : 'Training Needed'}
              </div>
            </div>
          </div>
          <div className="h-44 relative">
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 800 200">
              <defs>
                <linearGradient id="latencyGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#460df2" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#460df2" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 160 Q 100 140, 200 150 T 400 100 T 600 80 T 800 40 V 200 H 0 Z" fill="url(#latencyGrad)" />
              <path d="M0 160 Q 100 140, 200 150 T 400 100 T 600 80 T 800 40" fill="none" stroke="#460df2" strokeLinecap="round" strokeWidth="3" />
              <circle cx="800" cy="40" fill="#460df2" r="6">
                <animate attributeName="r" values="6;10;6" dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite" />
              </circle>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
