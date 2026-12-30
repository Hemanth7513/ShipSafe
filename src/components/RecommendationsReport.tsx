'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { ScanResult, Finding } from '@/lib/types/scan';
import { generateMarkdownReport } from '@/lib/scanner/scoring/engine';
import {
  getSiteSpecificGuidance,
  resolveDetectedFramework,
  FRAMEWORK_LABELS,
} from '@/lib/scanner/remediation/framework-prompts';
import { copyToClipboard } from '@/lib/utils/clipboard';
import GlassDropdown, { DropdownOption } from './ui/GlassDropdown';
import MorphIcon from './ui/MorphIcon';
import {
  Download,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  CheckCircle2,
  ChevronDown,
  Copy,
  Check,
  Sparkles,
  Share2,
} from 'lucide-react';

interface RecommendationsReportProps {
  result: ScanResult;
  selectedFramework?: string;
  onFrameworkChange?: (fw: string) => void;
}

function RecommendationCard({
  finding,
  index,
  priority,
  frameworkDetected,
}: {
  finding: Finding;
  index: number;
  priority: 'urgent' | 'hardening';
  frameworkDetected?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const aiPrompt = getSiteSpecificGuidance(finding, frameworkDetected);
  const detectedKey = resolveDetectedFramework(frameworkDetected);
  const hasPrompt = Boolean(aiPrompt && aiPrompt !== finding.remediationSummary);
  const isUrgent = priority === 'urgent';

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

  return (
    <motion.div
      layout
      className={`rounded-2xl liquid-glass border-l-2 space-y-3.5 print:border-neutral-300 print:bg-white print:text-black print:break-inside-avoid ${
        isUrgent
          ? 'border-l-red-500 p-5 sm:p-6 print:border-l-red-600'
          : 'border-l-amber-400/80 p-4 sm:p-5 flex flex-col justify-between print:border-l-amber-600'
      }`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <span
              className={`font-mono font-bold px-2 py-0.5 border ${
                isUrgent
                  ? 'text-xs rounded-md bg-red-500/10 text-red-400 border-red-500/30 print:bg-red-50 print:text-red-700 print:border-red-300'
                  : 'text-[10px] uppercase rounded-full bg-amber-500/10 text-amber-400 border-amber-500/30 print:bg-amber-50 print:text-amber-700 print:border-amber-300'
              }`}
            >
              #{index + 1} • {finding.severity.toUpperCase()}
            </span>
            {isUrgent && (
              <h4 className="text-sm sm:text-base font-semibold text-white print:text-black">
                {finding.title}
              </h4>
            )}
          </div>

          {isUrgent ? (
            finding.owaspMapping && (
              <span className="text-[11px] font-mono text-neutral-400 print:text-neutral-600">
                {finding.owaspMapping}
              </span>
            )
          ) : (
            <span className="text-[10px] font-mono text-neutral-500 uppercase shrink-0">
              {finding.category}
            </span>
          )}
        </div>

        {!isUrgent && (
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-white leading-snug print:text-black">
              {finding.title}
            </h4>
            {finding.owaspMapping && (
              <div className="text-[10px] font-mono text-neutral-500 print:text-neutral-600">
                {finding.owaspMapping}
              </div>
            )}
          </div>
        )}

        {isUrgent && finding.assetUrl && (
          <div className="text-xs font-mono text-neutral-400 liquid-glass-well px-3 py-1.5 rounded-xl truncate print:bg-neutral-50 print:text-neutral-700 print:border-neutral-200">
            Asset: {finding.assetUrl}
          </div>
        )}

        {isUrgent && finding.maskedEvidence && (
          <pre className="text-xs font-mono text-amber-200/90 liquid-glass-well p-3 rounded-xl overflow-x-auto whitespace-pre-wrap print:bg-neutral-50 print:text-neutral-900 print:border-neutral-200">
            {finding.maskedEvidence}
          </pre>
        )}

        {isUrgent ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl liquid-glass-well p-3.5 space-y-1 print:bg-neutral-50 print:border-neutral-200">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 print:text-neutral-600">
                Why It Matters
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed print:text-neutral-800">
                {finding.impact}
              </p>
            </div>

            <div className="rounded-xl liquid-glass-well p-3.5 space-y-1 print:bg-neutral-50 print:border-neutral-200">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-300 flex items-center space-x-1.5 print:text-neutral-700">
                <Wrench className="h-3 w-3" />
                <span>
                  Recommended Fix{detectedKey ? ` (${FRAMEWORK_LABELS[detectedKey]})` : ''}
                </span>
              </div>
              <p className="text-xs text-neutral-200 leading-relaxed print:text-neutral-900">
                {finding.remediationSummary}
              </p>
            </div>
          </div>
        ) : (
          <>
            <p className="text-xs text-neutral-400 leading-relaxed print:text-neutral-700">
              {finding.impact}
            </p>
            <div className="rounded-xl liquid-glass-well p-3 space-y-1 print:bg-neutral-50 print:border-neutral-200">
              <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 flex items-center space-x-1 print:text-neutral-600">
                <Wrench className="h-3 w-3" />
                <span>Fix{detectedKey ? ` (${FRAMEWORK_LABELS[detectedKey]})` : ''}</span>
              </div>
              <p className="text-xs text-neutral-200 leading-relaxed print:text-neutral-900">
                {finding.remediationSummary}
              </p>
            </div>
          </>
        )}
      </div>

      {hasPrompt && (
        <div className="pt-0.5">
          {/* Uncluttered single split pill for Prompt view & quick copy */}
          <div className="print:hidden inline-flex items-center rounded-xl border border-white/15 bg-white/[0.04] overflow-hidden">
            <motion.button
              type="button"
              aria-expanded={expanded}
              whileTap={{ scale: 0.97 }}
              onClick={() => setExpanded(!expanded)}
              className="inline-flex items-center space-x-1.5 text-[11px] font-medium text-neutral-200 hover:text-white px-2.5 py-1.5 hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <span>AI Prompt</span>
              <motion.span
                animate={{ rotate: expanded ? 180 : 0 }}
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
              className="inline-flex items-center space-x-1 text-[11px] font-mono text-neutral-300 hover:text-white px-2.5 py-1.5 border-l border-white/10 hover:bg-white/[0.08] transition-colors cursor-pointer"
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

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                key="rec-prompt-drawer"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden print:hidden"
              >
                <div className="mt-2.5 rounded-xl bg-black/50 border border-white/[0.08] p-3.5 space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                    AI Remediation Prompt
                  </div>
                  <div className="text-xs font-mono text-neutral-300 whitespace-pre-wrap leading-relaxed">
                    {aiPrompt}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Always render prompt in print/PDF output */}
          <div className="hidden print:block mt-2.5 rounded-xl bg-white border border-neutral-200 p-3.5 space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-600">
              AI Remediation Prompt
            </div>
            <div className="text-xs font-mono text-neutral-800 whitespace-pre-wrap leading-relaxed">
              {aiPrompt}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function RecommendationsReport({
  result,
  selectedFramework = 'auto',
  onFrameworkChange,
}: RecommendationsReportProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const effectiveFramework =
    selectedFramework !== 'auto' ? selectedFramework : result.frameworkDetected;

  const urgentFindings = result.findings.filter(
    (f) => f.severity === 'critical' || f.severity === 'high'
  );
  const hardeningFindings = result.findings.filter(
    (f) => f.severity === 'medium' || f.severity === 'low'
  );
  const safeFindings = result.findings.filter((f) => f.severity === 'info');

  const actionableFindings = [...urgentFindings, ...hardeningFindings];
  const actionableCount = actionableFindings.length;
  const formattedDate = new Date(result.scannedAt).toUTCString();

  const buildReportPayload = (): ScanResult => ({
    ...result,
    frameworkDetected: effectiveFramework,
  });

  const handleCopyAllPrompts = async () => {
    if (actionableFindings.length === 0) return;
    const bundle = actionableFindings
      .map((finding, idx) => {
        const prompt = getSiteSpecificGuidance(finding, effectiveFramework);
        return `## ${idx + 1}. [${finding.severity.toUpperCase()}] ${finding.title}\n${
          finding.owaspMapping ? `Policy: ${finding.owaspMapping}\n` : ''
        }\n${prompt}`;
      })
      .join('\n\n---\n\n');

    const ok = await copyToClipboard(
      `# Security Fixes for ${result.targetHost} (${effectiveFramework || 'Generic Web App'})\n\n${bundle}`
    );
    if (ok) {
      setCopiedAll(true);
      toast.success(`Copied ${actionableFindings.length} tailored AI prompts`);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedAll(false), 1800);
    } else {
      toast.error('Clipboard access unavailable');
    }
  };

  const handleCopyMarkdown = async () => {
    const md = generateMarkdownReport(buildReportPayload());
    const ok = await copyToClipboard(md);
    if (ok) {
      toast.success('Markdown report copied to clipboard');
    } else {
      toast.error('Clipboard access unavailable');
    }
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownReport(buildReportPayload());
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeHost = result.targetHost.replace(/[^a-zA-Z0-9.-]/g, '_');
    link.download = `shipsafe-report-${safeHost}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded shipsafe-report-${safeHost}.md`);
  };

  const exportMenuItems: DropdownOption[] = [
    {
      id: 'copy-md',
      label: 'Copy Markdown',
      meta: '.md',
      icon: <Copy className="h-3.5 w-3.5" />,
      onSelect: handleCopyMarkdown,
    },
    {
      id: 'download-md',
      label: 'Download Report',
      meta: '.md',
      icon: <Download className="h-3.5 w-3.5" />,
      onSelect: handleDownloadMarkdown,
    },
    {
      id: 'print-pdf',
      label: 'Save PDF / Print',
      meta: 'PDF',
      icon: <Printer className="h-3.5 w-3.5" />,
      onSelect: () => window.print(),
    },
  ];

  return (
    <div className="space-y-8 print:space-y-6">
      {/* Executive Report Header + Uncluttered 3-Control Export Bar */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:border-neutral-300 print:bg-white print:text-black">
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 print:text-neutral-600">
            Recommendations Report
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white print:text-black">
            {result.targetHost} — Grade {result.grade} ({result.overallScore}/100)
          </h3>
          <p className="text-xs text-neutral-400 font-mono print:text-neutral-600">
            Scanned {formattedDate} • Stack: {effectiveFramework || 'Generic Web App'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {onFrameworkChange && (
            <label className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl liquid-glass-well text-xs font-mono text-neutral-300">
              <span className="text-neutral-500">Stack:</span>
              <select
                aria-label="Target stack for AI prompts"
                value={selectedFramework}
                onChange={(e) => onFrameworkChange(e.target.value)}
                className="bg-transparent text-white outline-none cursor-pointer"
              >
                <option value="auto" className="bg-[#0B0D11] text-white">
                  Auto ({result.frameworkDetected || 'Generic'})
                </option>
                <option value="Next.js" className="bg-[#0B0D11] text-white">
                  Next.js
                </option>
                <option value="Vite" className="bg-[#0B0D11] text-white">
                  Vite / React
                </option>
                <option value="Express" className="bg-[#0B0D11] text-white">
                  Express
                </option>
                <option value="Remix" className="bg-[#0B0D11] text-white">
                  Remix
                </option>
              </select>
            </label>
          )}

          {actionableCount > 0 && (
            <motion.button
              type="button"
              layout
              whileTap={{ scale: 0.97 }}
              onClick={handleCopyAllPrompts}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl liquid-glass-well hover:border-white/25 text-xs font-medium text-neutral-100 transition-colors cursor-pointer"
            >
              <MorphIcon iconKey={copiedAll ? 'check' : 'sparkles'}>
                {copiedAll ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-neutral-300" />
                )}
              </MorphIcon>
              <span>{copiedAll ? 'Copied All' : 'Copy All Prompts'}</span>
            </motion.button>
          )}

          <GlassDropdown
            trigger={
              <span className="inline-flex items-center space-x-1.5">
                <Share2 className="h-3.5 w-3.5" />
                <span>Export</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </span>
            }
            triggerClassName="inline-flex items-center px-4 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition-colors cursor-pointer"
            items={exportMenuItems}
          />
        </div>
      </div>

      {/* Print-Only Severity Summary */}
      <div className="hidden print:grid grid-cols-4 gap-3">
        <div className="rounded-xl border border-neutral-300 p-3">
          <div className="text-[10px] font-mono uppercase text-neutral-600">Score</div>
          <div className="text-lg font-bold text-black">
            {result.grade} ({result.overallScore}/100)
          </div>
        </div>
        <div className="rounded-xl border border-neutral-300 p-3">
          <div className="text-[10px] font-mono uppercase text-neutral-600">Fix Now</div>
          <div className="text-lg font-bold text-red-700">{urgentFindings.length}</div>
        </div>
        <div className="rounded-xl border border-neutral-300 p-3">
          <div className="text-[10px] font-mono uppercase text-neutral-600">Harden</div>
          <div className="text-lg font-bold text-amber-700">{hardeningFindings.length}</div>
        </div>
        <div className="rounded-xl border border-neutral-300 p-3">
          <div className="text-[10px] font-mono uppercase text-neutral-600">Verified Safe</div>
          <div className="text-lg font-bold text-emerald-700">{safeFindings.length}</div>
        </div>
      </div>

      {/* Summary */}
      <div className="rounded-2xl liquid-glass-well p-5 space-y-1.5 print:border-neutral-300 print:bg-neutral-50 print:text-black">
        <h4 className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 print:text-neutral-600">
          Summary
        </h4>
        {actionableCount === 0 ? (
          <p className="text-sm text-emerald-300 leading-relaxed print:text-emerald-800">
            No actionable security hygiene issues were detected on {result.targetHost}. Public headers, client bundles, and endpoints align with baseline checks.
          </p>
        ) : (
          <p className="text-sm text-neutral-200 leading-relaxed print:text-neutral-800">
            Found <span className="font-semibold text-white print:text-black">{actionableCount}</span> actionable{' '}
            {actionableCount === 1 ? 'recommendation' : 'recommendations'} for{' '}
            <span className="font-mono">{result.targetHost}</span>
            {urgentFindings.length > 0
              ? ` (${urgentFindings.length} urgent ${urgentFindings.length === 1 ? 'fix' : 'fixes'} and ${hardeningFindings.length} hardening ${hardeningFindings.length === 1 ? 'item' : 'items'}).`
              : ` (${hardeningFindings.length} hardening ${hardeningFindings.length === 1 ? 'item' : 'items'}, 0 critical/high leaks).`}
          </p>
        )}
      </div>

      {/* Priority 1: Fix Immediately */}
      {urgentFindings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center space-x-2 text-red-400 print:text-red-700">
            <ShieldAlert className="h-4 w-4" />
            <h4 className="text-xs font-bold uppercase tracking-wider font-mono">
              Priority 1 — Fix Immediately ({urgentFindings.length})
            </h4>
          </div>
          <div className="space-y-4">
            {urgentFindings.map((finding, idx) => (
              <RecommendationCard
                key={finding.id + idx}
                finding={finding}
                index={idx}
                priority="urgent"
                frameworkDetected={effectiveFramework}
              />
            ))}
          </div>
        </section>
      )}

      {/* Priority 2: Recommended Hardening */}
      {hardeningFindings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center space-x-2 text-amber-400 print:text-amber-700">
            <ShieldCheck className="h-4 w-4" />
            <h4 className="text-xs font-bold uppercase tracking-wider font-mono">
              Priority 2 — Recommended Hardening ({hardeningFindings.length})
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hardeningFindings.map((finding, idx) => (
              <RecommendationCard
                key={finding.id + idx}
                finding={finding}
                index={urgentFindings.length + idx}
                priority="hardening"
                frameworkDetected={effectiveFramework}
              />
            ))}
          </div>
        </section>
      )}

      {/* Verified Safe */}
      {safeFindings.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center space-x-2 text-emerald-400 print:text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <h4 className="text-xs font-bold uppercase tracking-wider font-mono">
              Verified Safe ({safeFindings.length})
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {safeFindings.map((finding, idx) => (
              <div
                key={finding.id + idx}
                className="rounded-xl liquid-glass-well p-3.5 space-y-1 print:border-neutral-300 print:bg-white"
              >
                <div className="text-xs font-semibold text-neutral-200 print:text-black">
                  {finding.title}
                </div>
                <div className="text-xs text-neutral-400 leading-relaxed print:text-neutral-700">
                  {finding.impact}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
