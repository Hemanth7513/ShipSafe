'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ScanResult, LetterGrade } from '@/lib/types/scan';
import { FileText, RotateCcw, ShieldCheck, AlertOctagon, Wrench, CheckCircle2 } from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import NumberTicker from './ui/NumberTicker';

interface ScoreCardProps {
  result: ScanResult;
  onReset: () => void;
  onViewReport?: () => void;
  isReportView?: boolean;
}

function getGradeStyles(grade: LetterGrade) {
  switch (grade) {
    case 'A':
      return {
        text: 'text-emerald-400',
        stroke: '#34d399',
        beam: 'rgba(52, 211, 153, 0.6)',
        spotlight: 'rgba(52, 211, 153, 0.09)',
        glow: 'drop-shadow(0 0 8px rgba(52, 211, 153, 0.45))',
        bg: 'bg-emerald-500/[0.08]',
        border: 'border-emerald-500/30',
        label: 'Production Hardened',
      };
    case 'B':
      return {
        text: 'text-neutral-100',
        stroke: '#e5e5e5',
        beam: 'rgba(229, 229, 229, 0.5)',
        spotlight: 'rgba(255, 255, 255, 0.075)',
        glow: 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.35))',
        bg: 'bg-white/[0.06]',
        border: 'border-white/20',
        label: 'Good Hygiene',
      };
    case 'C':
      return {
        text: 'text-amber-400',
        stroke: '#fbbf24',
        beam: 'rgba(251, 191, 36, 0.55)',
        spotlight: 'rgba(251, 191, 36, 0.08)',
        glow: 'drop-shadow(0 0 8px rgba(251, 191, 36, 0.4))',
        bg: 'bg-amber-500/[0.08]',
        border: 'border-amber-500/30',
        label: 'Needs Hardening',
      };
    case 'D':
      return {
        text: 'text-orange-400',
        stroke: '#fb923c',
        beam: 'rgba(251, 146, 60, 0.6)',
        spotlight: 'rgba(251, 146, 60, 0.09)',
        glow: 'drop-shadow(0 0 8px rgba(251, 146, 60, 0.45))',
        bg: 'bg-orange-500/[0.08]',
        border: 'border-orange-500/30',
        label: 'High Risk',
      };
    case 'F':
      return {
        text: 'text-red-400',
        stroke: '#f87171',
        beam: 'rgba(248, 113, 113, 0.65)',
        spotlight: 'rgba(248, 113, 113, 0.1)',
        glow: 'drop-shadow(0 0 8px rgba(248, 113, 113, 0.5))',
        bg: 'bg-red-500/[0.08]',
        border: 'border-red-500/30',
        label: 'Critical Leaks Detected',
      };
  }
}

export default function ScoreCard({ result, onReset, onViewReport, isReportView }: ScoreCardProps) {
  const gradeStyle = getGradeStyles(result.grade);
  const urgentCount = result.severityCounts.critical + result.severityCounts.high;
  const hardeningCount = result.severityCounts.medium + result.severityCounts.low;
  const safeCount = result.severityCounts.info;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, result.overallScore));
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference;

  return (
    <div className="w-full max-w-6xl mx-auto mb-8 print:hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Card: Score Ring + Target Identity */}
        <SpotlightCard
          spotlightColor={gradeStyle.spotlight}
          borderBeamColor={gradeStyle.beam}
          borderBeamDurationSec={8}
          className="lg:col-span-7 rounded-3xl border border-white/10 hover:border-white/20 bg-[#0B0D11]/90 backdrop-blur-2xl p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] transition-colors flex flex-col sm:flex-row items-center sm:items-stretch gap-6"
        >

          <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="7"
              />
              <motion.circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={gradeStyle.stroke}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                style={{ filter: gradeStyle.glow }}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-black font-mono leading-none ${gradeStyle.text}`}>
                {result.grade}
              </span>
              <NumberTicker
                value={result.overallScore}
                suffix="/100"
                className="text-[10px] font-mono text-neutral-400 mt-1"
              />
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between text-center sm:text-left space-y-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${gradeStyle.border} ${gradeStyle.bg} ${gradeStyle.text}`}>
                  {gradeStyle.label}
                </span>
                {result.isDemoTarget && (
                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.05] text-neutral-400 border border-white/10">
                    Demo Target
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight break-all">
                {result.targetHost}
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-mono text-neutral-400">
              <span className="px-2.5 py-1 rounded-lg bg-[#050608] border border-white/[0.06]">
                Stack: <span className="text-neutral-200">{result.frameworkDetected || 'Generic Web App'}</span>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#050608] border border-white/[0.06]">
                {(result.durationMs / 1000).toFixed(2)}s
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#050608] border border-white/[0.06]">
                IP: {result.resolvedIp}
              </span>
            </div>
          </div>
        </SpotlightCard>

        {/* Right Card: Priority Breakdown + Actions */}
        <SpotlightCard className="lg:col-span-5 rounded-3xl border border-white/10 hover:border-white/20 bg-[#0B0D11]/90 backdrop-blur-2xl p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] transition-colors flex flex-col justify-between gap-5">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#050608]/80 border border-white/[0.06] p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between text-red-400">
                <AlertOctagon className="h-3.5 w-3.5" />
                <NumberTicker value={urgentCount} className="text-lg font-bold font-mono" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mt-2">
                Fix Now
              </span>
            </div>

            <div className="rounded-2xl bg-[#050608]/80 border border-white/[0.06] p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between text-amber-400">
                <Wrench className="h-3.5 w-3.5" />
                <NumberTicker value={hardeningCount} className="text-lg font-bold font-mono" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mt-2">
                Harden
              </span>
            </div>

            <div className="rounded-2xl bg-[#050608]/80 border border-white/[0.06] p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <NumberTicker value={safeCount} className="text-lg font-bold font-mono" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mt-2">
                Safe
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            {onViewReport && !isReportView ? (
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onViewReport}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
              >
                <FileText className="h-4 w-4 text-neutral-300" />
                <span>Recommendations Report</span>
              </motion.button>
            ) : (
              <div className="flex-1 flex items-center space-x-2 px-3 py-2 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 text-[11px] font-mono text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Viewing Report</span>
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onReset}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>New Audit</span>
            </motion.button>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
