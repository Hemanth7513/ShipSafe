'use client';

import React, { useState, useMemo } from 'react';
import { Check, BarChart3 } from 'lucide-react';
import { calculateScoreAndGrade } from '@/lib/scanner/scoring/engine';
import { Finding, FindingSeverity, LetterGrade } from '@/lib/types/scan';

interface SimOption {
  id: string;
  category: Finding['category'];
  severity: Exclude<FindingSeverity, 'info'>;
  title: string;
  deduction: number;
  selected: boolean;
}

const DEFAULT_OPTIONS: SimOption[] = [
  {
    id: 'f1',
    category: 'baas',
    severity: 'critical',
    title: 'Leaked Supabase service_role Key in Client Bundle',
    deduction: 40,
    selected: true,
  },
  {
    id: 'f2',
    category: 'artifacts',
    severity: 'high',
    title: 'Exposed Production Source Map (.js.map)',
    deduction: 25,
    selected: true,
  },
  {
    id: 'f3',
    category: 'secrets',
    severity: 'high',
    title: 'Leaked AWS Access Key ID (AKIA...)',
    deduction: 25,
    selected: false,
  },
  {
    id: 'f4',
    category: 'headers',
    severity: 'medium',
    title: 'Missing Content-Security-Policy (CSP)',
    deduction: 12,
    selected: true,
  },
  {
    id: 'f5',
    category: 'headers',
    severity: 'medium',
    title: 'Missing Strict-Transport-Security (HSTS)',
    deduction: 12,
    selected: false,
  },
  {
    id: 'f6',
    category: 'cookies',
    severity: 'high',
    title: 'Auth Cookie Missing HttpOnly Directive',
    deduction: 25,
    selected: false,
  },
  {
    id: 'f7',
    category: 'headers',
    severity: 'low',
    title: 'Missing X-Content-Type-Options: nosniff',
    deduction: 5,
    selected: true,
  },
];

const GRADE_STYLE: Record<LetterGrade, { color: string; bg: string; border: string; desc: string }> = {
  A: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', desc: 'Production hardened (90–100)' },
  B: { color: 'text-neutral-100', bg: 'bg-white/[0.06]', border: 'border-white/20', desc: 'Good hygiene, minor gaps (80–89)' },
  C: { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', desc: 'Needs hardening (70–79)' },
  D: { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', desc: 'High risk exposure (60–69)' },
  F: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', desc: 'Critical leaks detected (<60)' },
};

export default function ScoringSimulator() {
  const [items, setItems] = useState<SimOption[]>(DEFAULT_OPTIONS);

  const toggleItem = (id: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item)));
  };

  const selectedItems = useMemo(() => items.filter((i) => i.selected), [items]);

  const { overallScore, grade } = useMemo(() => {
    const findings: Finding[] = selectedItems.map((item) => ({
      id: item.id,
      category: item.category,
      severity: item.severity,
      title: item.title,
      impact: '',
      remediationSummary: '',
      fixPrompt: '',
      deduction: item.deduction,
    }));
    return calculateScoreAndGrade(findings);
  }, [selectedItems]);

  const gradeInfo = GRADE_STYLE[grade];

  const setPreset = (mode: 'clean' | 'typical' | 'compromised') => {
    if (mode === 'clean') {
      setItems((prev) => prev.map((i) => ({ ...i, selected: false })));
    } else if (mode === 'typical') {
      setItems((prev) => prev.map((i) => ({ ...i, selected: ['f1', 'f2', 'f4', 'f7'].includes(i.id) })));
    } else {
      setItems((prev) => prev.map((i) => ({ ...i, selected: true })));
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0B0D11]/90 backdrop-blur-2xl p-6 md:p-8 space-y-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-2 text-[11px] font-mono text-neutral-400">
            <BarChart3 className="h-3.5 w-3.5 text-white" />
            <span>Scoring Model</span>
          </div>
          <h3 className="text-lg md:text-xl font-bold text-white tracking-tight">
            Scoring &amp; Grade Simulator
          </h3>
          <p className="text-xs text-neutral-400 max-w-xl">
            Runs the live scoring engine with per-severity caps (Critical ≤ 80, High ≤ 50, Medium ≤ 36, Low ≤ 15).
          </p>
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={() => setPreset('clean')}
            className="text-[10px] font-mono px-2.5 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 border border-white/10 transition-colors"
          >
            Clean (A)
          </button>
          <button
            type="button"
            onClick={() => setPreset('typical')}
            className="text-[10px] font-mono px-2.5 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 border border-white/10 transition-colors"
          >
            Typical MVP (F)
          </button>
          <button
            type="button"
            onClick={() => setPreset('compromised')}
            className="text-[10px] font-mono px-2.5 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 border border-white/10 transition-colors"
          >
            All Selected (F)
          </button>
        </div>
      </div>

      {/* Live Score Output Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-[#050608] border border-white/[0.08] items-center">
        <div className="flex items-center space-x-4 sm:border-r sm:border-white/[0.06] pr-4">
          <div className="text-4xl md:text-5xl font-black font-mono text-white tracking-tight">
            {overallScore}
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
              Calculated Score
            </span>
            <span className="text-xs text-neutral-400 font-mono">
              100 - {100 - overallScore} capped pts
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-4 sm:border-r sm:border-white/[0.06] pr-4">
          <div className={`px-4 py-2 rounded-2xl border font-black text-2xl font-mono ${gradeInfo.bg} ${gradeInfo.border} ${gradeInfo.color}`}>
            {grade}
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
              Grade
            </span>
            <span className="text-xs text-neutral-300 font-medium">
              {gradeInfo.desc}
            </span>
          </div>
        </div>

        <div className="space-y-1.5 sm:pl-2">
          <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
            <span>Active Findings:</span>
            <span className="text-white font-bold">{selectedItems.length}</span>
          </div>
          <div className="h-2 w-full bg-white/[0.05] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                overallScore >= 80 ? 'bg-emerald-400' : overallScore >= 60 ? 'bg-amber-400' : 'bg-red-500'
              }`}
              style={{ width: `${overallScore}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checkboxes List */}
      <div className="space-y-2">
        <span className="text-[11px] font-mono text-neutral-500 block">
          Toggle findings to test score calculation:
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => toggleItem(item.id)}
              className={`w-full text-left cursor-pointer rounded-xl border p-3 transition-colors flex items-center justify-between select-none ${
                item.selected
                  ? 'bg-white/[0.04] border-white/20 text-white'
                  : 'bg-[#050608]/60 border-white/[0.05] text-neutral-400 hover:border-white/10 hover:text-neutral-300'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0 pr-2">
                <div className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                  item.selected ? 'bg-white border-white text-black' : 'border-white/20 bg-transparent'
                }`}>
                  {item.selected && <Check className="h-3 w-3 stroke-[3]" />}
                </div>

                <div className="truncate">
                  <span className={`text-xs font-mono truncate block ${item.selected ? 'text-white' : 'text-neutral-400'}`}>
                    {item.title}
                  </span>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    {item.category}
                  </span>
                </div>
              </div>

              <span className={`text-xs font-mono font-bold shrink-0 px-2 py-0.5 rounded border ${
                item.severity === 'critical'
                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                  : item.severity === 'high'
                  ? 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                  : item.severity === 'medium'
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-neutral-500/10 text-neutral-400 border-white/10'
              }`}>
                -{item.deduction}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
