'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Finding, FindingSeverity } from '@/lib/types/scan';
import {
  resolveDetectedFramework,
  getSiteSpecificGuidance,
  FRAMEWORK_LABELS,
} from '@/lib/scanner/remediation/framework-prompts';
import { AlertCircle, AlertTriangle, Info, CheckCircle2, ChevronDown, ChevronUp, Wrench } from 'lucide-react';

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
  const [showSteps, setShowSteps] = useState(false);

  const badge = getSeverityBadge(finding.severity);
  const IconComponent = badge.icon;
  const detectedKey = resolveDetectedFramework(frameworkDetected);
  const tailoredGuidance = getSiteSpecificGuidance(finding, frameworkDetected);

  // Compact card for informational / verified-safe items so they don't overwhelm the client
  if (finding.severity === 'info') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.3) }}
        className="w-full rounded-xl border border-white/[0.07] bg-[#0B0D11]/60 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4), ease: [0.22, 1, 0.36, 1] }}
      className={`w-full rounded-2xl border border-white/10 border-l-2 ${badge.accent} bg-[#0B0D11]/90 backdrop-blur-xl p-5 md:p-6 shadow-lg hover:border-white/20 transition-all space-y-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]`}
    >
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5">
          <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${badge.border} ${badge.bg} ${badge.text}`}>
            <IconComponent className="h-3.5 w-3.5" />
            <span>{badge.label}</span>
          </span>

          <span className="text-xs font-mono text-neutral-400 px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
            {finding.category.toUpperCase()}
          </span>

          {finding.owaspMapping && (
            <span className="hidden md:inline-block text-[11px] font-mono text-neutral-400 truncate max-w-[280px]">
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

      {/* Title */}
      <h3 className="text-base md:text-lg font-semibold text-white leading-snug">
        {finding.title}
      </h3>

      {/* Asset location if present */}
      {finding.assetUrl && (
        <div className="flex items-center space-x-2 text-xs font-mono text-neutral-400 bg-[#050608] rounded-lg px-3 py-1.5 border border-white/[0.06] overflow-x-auto">
          <span className="text-neutral-500 shrink-0">Asset:</span>
          <span className="text-neutral-300 truncate">{finding.assetUrl}</span>
        </div>
      )}

      {/* Evidence snippet if present */}
      {finding.maskedEvidence && (
        <div className="space-y-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
            Evidence (Redacted):
          </span>
          <pre className="text-xs font-mono text-amber-200/90 bg-[#050608] p-3 rounded-xl border border-white/[0.08] overflow-x-auto whitespace-pre-wrap">
            {finding.maskedEvidence}
          </pre>
        </div>
      )}

      {/* Plain-English Impact */}
      <div className="bg-[#050608]/80 rounded-xl p-3.5 border border-white/[0.06] space-y-1">
        <span className="text-xs font-semibold text-neutral-300">Why It Matters</span>
        <p className="text-xs text-neutral-400 leading-relaxed">
          {finding.impact}
        </p>
      </div>

      {/* Site-Specific Recommendation */}
      <div className="bg-white/[0.02] rounded-xl p-3.5 border border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Wrench className="h-3.5 w-3.5 text-neutral-300 shrink-0" />
            <span className="text-xs font-semibold text-white">
              Recommended Fix
              {detectedKey ? ` (${FRAMEWORK_LABELS[detectedKey]})` : ''}
            </span>
          </div>

          {tailoredGuidance && tailoredGuidance !== finding.remediationSummary && (
            <button
              type="button"
              onClick={() => setShowSteps(!showSteps)}
              className="text-[11px] text-neutral-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-all flex items-center space-x-1 font-medium cursor-pointer"
            >
              <span>{showSteps ? 'Hide Steps' : 'Implementation Steps'}</span>
              {showSteps ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          )}
        </div>

        <p className="text-xs text-neutral-300 leading-relaxed">
          {finding.remediationSummary}
        </p>

        <AnimatePresence>
          {showSteps && tailoredGuidance && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-1 p-3.5 bg-[#050608] rounded-xl border border-white/[0.08] font-mono text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed">
                {tailoredGuidance}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
