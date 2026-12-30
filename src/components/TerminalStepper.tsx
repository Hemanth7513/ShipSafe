'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { ScanProgressEvent, ScanProgressStepId } from '@/lib/types/scan';
import BorderBeam from './ui/BorderBeam';
import MorphIcon from './ui/MorphIcon';

interface TerminalStepperProps {
  targetUrl: string;
  progress?: ScanProgressEvent | null;
  onCancel?: () => void;
}

const STEPS: { id: ScanProgressStepId; label: string }[] = [
  { id: 'resolving_ssrf', label: 'Resolving DNS and checking SSRF boundary...' },
  { id: 'fetching_headers', label: 'Inspecting HTTP response headers and cookies...' },
  { id: 'discovering_scripts', label: 'Discovering client-side JavaScript bundles...' },
  { id: 'analyzing_secrets', label: 'Running Shannon entropy & BaaS JWT inspection...' },
  { id: 'verifying_artifacts', label: 'Checking build artifact signatures (/.env, /.git, .js.map)...' },
  { id: 'calculating_score', label: 'Computing weighted score and remediation prompts...' },
];

export default function TerminalStepper({ targetUrl, progress, onCancel }: TerminalStepperProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const start = Date.now();
    setElapsedMs(0);
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => clearInterval(timer);
  }, [targetUrl]);

  const activeIdx = progress
    ? progress.step === 'completed'
      ? STEPS.length
      : Math.max(
          0,
          STEPS.findIndex((s) => s.id === progress.step)
        )
    : 0;

  const progressPercent = progress?.progressPercent ?? 12;

  return (
    <div className="w-full max-w-3xl mx-auto my-8" aria-live="polite">
      <div className="relative rounded-2xl liquid-glass overflow-hidden">
        <BorderBeam color="rgba(52, 211, 153, 0.75)" durationSec={3.6} />

        {/* Terminal Title Bar */}
        <div className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-white/[0.02] gap-3">
          <div className="flex items-center space-x-2 min-w-0">
            <div className="h-2.5 w-2.5 rounded-full bg-neutral-600 shrink-0" />
            <div className="h-2.5 w-2.5 rounded-full bg-neutral-600 shrink-0" />
            <div className="h-2.5 w-2.5 rounded-full bg-neutral-600 shrink-0" />
            <span className="text-xs font-mono text-neutral-400 ml-2 truncate">
              shipsafe --passive-audit
            </span>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <span className="text-[11px] font-mono text-neutral-400">
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
            <span className="hidden sm:inline-flex items-center space-x-1.5 text-[11px] font-mono text-neutral-400 max-w-[220px] truncate">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="truncate">{targetUrl}</span>
            </span>
            {onCancel && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onCancel}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg liquid-glass-well hover:border-white/20 text-[11px] font-mono text-neutral-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-3 w-3" />
                <span>Cancel</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Terminal Logs Body */}
        <div className="relative z-10 p-6 font-mono text-xs space-y-3 min-h-[230px]">
          {STEPS.map((step, idx) => {
            if (idx > activeIdx) return null;
            const isCompleted = idx < activeIdx;
            const isCurrent = idx === activeIdx;
            const message = isCurrent && progress?.message ? progress.message : step.label;

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22 }}
                className="flex items-start space-x-3"
              >
                <span className="text-neutral-600 select-none">0{idx + 1}.</span>

                <MorphIcon iconKey={isCompleted ? 'done' : 'spin'} className="mt-0.5 shrink-0">
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Loader2 className="h-4 w-4 text-emerald-400 animate-spin" />
                  )}
                </MorphIcon>

                <span className={isCompleted ? 'text-neutral-400' : 'text-white font-medium'}>
                  {message}
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="relative z-10 h-[2px] w-full bg-white/[0.06] overflow-hidden">
          <motion.div
            className="h-full bg-emerald-400"
            initial={{ width: '8%' }}
            animate={{ width: `${Math.max(8, Math.min(100, progressPercent))}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
      </div>
    </div>
  );
}
