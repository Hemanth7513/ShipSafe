'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Finding, FindingSeverity } from '@/lib/types/scan';
import {
  resolveDetectedFramework,
  getSiteSpecificGuidance,
  FRAMEWORK_LABELS,
} from '@/lib/scanner/remediation/framework-prompts';
import { copyToClipboard } from '@/lib/utils/clipboard';
import MorphIcon from './ui/MorphIcon';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  CheckCircle2,
  ChevronDown,
  Wrench,
  Copy,
  Check,
} from 'lucide-react';

interface FindingCardProps {
  finding: Finding;
  frameworkDetected?: string;
  index?: number;
}

function getSeverityBadge(severity: FindingSeverity) {
  switch (severity) {
    case 'critical':
      return {
        text: 'text-red-400',
        bg: 'bg-red-500/[0.08]',
        border: 'border-red-500/30',
        accent: 'border-l-red-500',
        label: 'CRITICAL',
        icon: AlertCircle,
      };
    case 'high':
      return {
        text: 'text-orange-400',
        bg: 'bg-orange-500/[0.08]',
        border: 'border-orange-500/30',
        accent: 'border-l-orange-500',
        label: 'HIGH',
        icon: AlertTriangle,
      };
    case 'medium':
      return {
        text: 'text-amber-400',
        bg: 'bg-amber-500/[0.08]',
        border: 'border-amber-500/30',
        accent: 'border-l-amber-400',
        label: 'MEDIUM',
        icon: AlertTriangle,
      };
    case 'low':
      return {
        text: 'text-neutral-300',
        bg: 'bg-white/[0.05]',
        border: 'border-white/15',
        accent: 'border-l-neutral-400',
        label: 'LOW',
        icon: Info,
      };
    case 'info':
      return {
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/[0.06]',
        border: 'border-emerald-500/20',
        accent: 'border-l-emerald-500/60',
        label: 'VERIFIED SAFE',
        icon: CheckCircle2,
      };
  }
}

export default function FindingCard({ finding, frameworkDetected, index = 0 }: FindingCardProps) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const badge = getSeverityBadge(finding.severity);
  const IconComponent = badge.icon;
  const detectedKey = resolveDetectedFramework(frameworkDetected);
  const aiPrompt = getSiteSpecificGuidance(finding, frameworkDetected);
  const hasPrompt = Boolean(aiPrompt && aiPrompt !== finding.remediationSummary);

  const handleCopyPrompt = async () => {
    if (!aiPrompt) return;
    const ok = await copyToClipboard(aiPrompt);
    if (ok) {
      setCopied(true);
      toast.success('AI remediation prompt copied');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Clipboard access unavailable');
    }
  };

  if (finding.severity === 'info') {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.25) }}
        className="w-full rounded-2xl liquid-glass-well px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${badge.border} ${badge.bg} ${badge.text}`}>
              <IconComponent className="h-3 w-3" />
              <span>{badge.label}</span>
            </span>
            <span className="text-xs font-medium text-neutral-200">{finding.title}</span>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">{finding.impact}</p>
        </div>
        {finding.assetUrl && (
          <span className="text-[11px] font-mono text-neutral-500 truncate max-w-xs shrink-0">
            {finding.assetUrl}
          </span>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.3) }}
      className={`w-full rounded-2xl liquid-glass border-l-2 ${badge.accent} p-5 md:p-6 hover:border-white/25 transition-colors space-y-4`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5">
          <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${badge.border} ${badge.bg} ${badge.text}`}>
            <IconComponent className="h-3.5 w-3.5" />
            <span>{badge.label}</span>
          </span>

          <span className="text-xs font-mono text-neutral-400 px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08]">
            {finding.category.toUpperCase()}
          </span>

          {finding.owaspMapping && (
            <span className="hidden md:inline-block text-[11px] font-mono text-neutral-400 truncate max-w-[300px]">
              {finding.owaspMapping}
            </span>
          )}
        </div>

        {finding.deduction > 0 && (
          <span className="text-xs font-mono font-semibold text-neutral-400 self-start sm:self-auto">
            -{finding.deduction} pts
          </span>
        )}
      </div>

      <h3 className="text-base md:text-lg font-semibold text-white leading-snug">
        {finding.title}
      </h3>

      {finding.assetUrl && (
        <div className="flex items-center space-x-2 text-xs font-mono text-neutral-400 liquid-glass-well rounded-xl px-3 py-1.5 overflow-x-auto">
          <span className="text-neutral-500 shrink-0">Asset:</span>
          <span className="text-neutral-300 truncate">{finding.assetUrl}</span>
        </div>
      )}

      {finding.maskedEvidence && (
        <div className="space-y-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
            Evidence (Redacted):
          </span>
          <pre className="text-xs font-mono text-amber-200/90 liquid-glass-well p-3 rounded-xl overflow-x-auto whitespace-pre-wrap">
            {finding.maskedEvidence}
          </pre>
        </div>
      )}

      <div className="liquid-glass-well rounded-xl p-3.5 space-y-1">
        <span className="text-xs font-semibold text-neutral-300">Why It Matters</span>
        <p className="text-xs text-neutral-400 leading-relaxed">{finding.impact}</p>
      </div>

      <div className="liquid-glass-well rounded-xl p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Wrench className="h-3.5 w-3.5 text-neutral-300 shrink-0" />
            <span className="text-xs font-semibold text-white">
              Recommended Fix{detectedKey ? ` (${FRAMEWORK_LABELS[detectedKey]})` : ''}
            </span>
          </div>

          {hasPrompt && (
            <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/[0.04] overflow-hidden">
              <motion.button
                type="button"
                aria-expanded={showPrompt}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowPrompt(!showPrompt)}
                className="px-2.5 py-1.5 text-[11px] text-neutral-200 hover:text-white hover:bg-white/[0.06] transition-colors inline-flex items-center space-x-1 font-medium cursor-pointer"
              >
                <span>AI Prompt</span>
                <motion.span
                  animate={{ rotate: showPrompt ? 180 : 0 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex"
                >
                  <ChevronDown className="h-3 w-3" />
                </motion.span>
              </motion.button>

              <motion.button
                type="button"
                layout
                whileTap={{ scale: 0.95 }}
                onClick={handleCopyPrompt}
                aria-label="Copy AI prompt"
                className="px-2.5 py-1.5 border-l border-white/10 text-[11px] text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors inline-flex items-center space-x-1 font-mono cursor-pointer"
              >
                <MorphIcon iconKey={copied ? 'check' : 'copy'}>
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </MorphIcon>
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </motion.button>
            </div>
          )}
        </div>

        <p className="text-xs text-neutral-300 leading-relaxed">
          {finding.remediationSummary}
        </p>

        <AnimatePresence initial={false}>
          {showPrompt && hasPrompt && (
            <motion.div
              key="prompt-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-1 p-3.5 bg-black/50 rounded-xl border border-white/[0.08] font-mono text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed">
                {aiPrompt}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
