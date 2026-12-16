'use client';

import React, { useState, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScanResult, Finding } from '@/lib/types/scan';
import { generateMarkdownReport } from '@/lib/scanner/scoring/engine';
import {
  getSiteSpecificGuidance,
  resolveDetectedFramework,
  FRAMEWORK_LABELS,
} from '@/lib/scanner/remediation/framework-prompts';
import {
  Download,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface RecommendationsReportProps {
  result: ScanResult;
}

function UrgentRecommendationCard({
  finding,
  index,
  frameworkDetected,
}: {
  finding: Finding;
  index: number;
  frameworkDetected?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const guidance = getSiteSpecificGuidance(finding, frameworkDetected);
  const detectedKey = resolveDetectedFramework(frameworkDetected);
  const hasSteps = Boolean(guidance && guidance !== finding.remediationSummary);

  return (
    <div className="gsap-report-card rounded-2xl border border-white/10 border-l-2 border-l-red-500 bg-[#0B0D11]/90 p-5 sm:p-6 space-y-4 print:border-neutral-300 print:border-l-red-600 print:bg-white print:text-black print:break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5">
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-red-500/10 text-red-400 border border-red-500/30 print:bg-red-50 print:text-red-700 print:border-red-300">
            #{index + 1} • {finding.severity.toUpperCase()}
          </span>
          <h4 className="text-sm sm:text-base font-semibold text-white print:text-black">
            {finding.title}
          </h4>
        </div>

        {finding.owaspMapping && (
          <span className="text-[11px] font-mono text-neutral-400 print:text-neutral-600">
            {finding.owaspMapping}
          </span>
        )}
      </div>

      {finding.assetUrl && (
        <div className="text-xs font-mono text-neutral-400 bg-[#050608] px-3 py-1.5 rounded-lg border border-white/[0.06] truncate print:bg-neutral-50 print:text-neutral-700 print:border-neutral-200">
          Asset: {finding.assetUrl}
        </div>
      )}

      {finding.maskedEvidence && (
        <pre className="text-xs font-mono text-amber-200/90 bg-[#050608] p-3 rounded-xl border border-white/[0.08] overflow-x-auto whitespace-pre-wrap print:bg-neutral-50 print:text-neutral-900 print:border-neutral-200">
          {finding.maskedEvidence}
        </pre>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#050608]/80 border border-white/[0.06] p-3.5 space-y-1 print:bg-neutral-50 print:border-neutral-200">
          <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 print:text-neutral-600">
            Why It Matters
          </div>
          <p className="text-xs text-neutral-300 leading-relaxed print:text-neutral-800">
            {finding.impact}
          </p>
        </div>

        <div className="rounded-xl bg-white/[0.02] border border-white/[0.08] p-3.5 space-y-1 print:bg-neutral-50 print:border-neutral-200">
          <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-300 flex items-center space-x-1.5 print:text-neutral-700">
            <Wrench className="h-3 w-3" />
            <span>
              Recommended Action{detectedKey ? ` (${FRAMEWORK_LABELS[detectedKey]})` : ''}
            </span>
          </div>
          <p className="text-xs text-neutral-200 leading-relaxed print:text-neutral-900">
            {finding.remediationSummary}
          </p>
        </div>
      </div>

      {hasSteps && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="print:hidden inline-flex items-center space-x-1.5 text-xs font-medium text-neutral-300 hover:text-white px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer"
          >
            <span>{expanded ? 'Hide Implementation Steps' : 'Show Implementation Steps'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <div className={`${expanded ? 'block' : 'hidden'} print:block mt-2.5 rounded-xl bg-[#050608] border border-white/[0.08] p-3.5 space-y-1.5 print:bg-white print:border-neutral-200`}>
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 print:text-neutral-600">
              Implementation Steps
            </div>
            <div className="text-xs font-mono text-neutral-300 whitespace-pre-wrap leading-relaxed print:text-neutral-800">
              {guidance}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HardeningBentoCard({
  finding,
  index,
  frameworkDetected,
}: {
  finding: Finding;
  index: number;
  frameworkDetected?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const guidance = getSiteSpecificGuidance(finding, frameworkDetected);
  const hasSteps = Boolean(guidance && guidance !== finding.remediationSummary);

  return (
    <div className="gsap-report-card rounded-2xl border border-white/10 border-l-2 border-l-amber-400/80 bg-[#0B0D11]/90 p-4 sm:p-5 flex flex-col justify-between gap-3.5 print:border-neutral-300 print:border-l-amber-600 print:bg-white print:text-black print:break-inside-avoid">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-block text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 print:bg-amber-50 print:text-amber-700 print:border-amber-300">
              #{index + 1} • {finding.severity}
            </span>
            <h4 className="text-sm font-semibold text-white leading-snug print:text-black">
              {finding.title}
            </h4>
          </div>
          <span className="text-[10px] font-mono text-neutral-500 uppercase shrink-0">
            {finding.category}
          </span>
        </div>

        <p className="text-xs text-neutral-400 leading-relaxed print:text-neutral-700">
          {finding.impact}
        </p>

        <div className="rounded-xl bg-[#050608]/80 border border-white/[0.06] p-3 space-y-1 print:bg-neutral-50 print:border-neutral-200">
          <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 flex items-center space-x-1 print:text-neutral-600">
            <Wrench className="h-3 w-3" />
            <span>Fix</span>
          </div>
          <p className="text-xs text-neutral-200 leading-relaxed print:text-neutral-900">
            {finding.remediationSummary}
          </p>
        </div>
      </div>

      {hasSteps && (
        <div>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="print:hidden inline-flex items-center space-x-1 text-[11px] font-medium text-neutral-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer"
          >
            <span>{expanded ? 'Hide Steps' : 'Implementation Steps'}</span>
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          <div className={`${expanded ? 'block' : 'hidden'} print:block mt-2 rounded-xl bg-[#050608] border border-white/[0.08] p-3 text-[11px] font-mono text-neutral-300 whitespace-pre-wrap leading-relaxed print:bg-white print:border-neutral-200 print:text-neutral-800`}>
            {guidance}
          </div>
        </div>
      )}
    </div>
  );
}

gsap.registerPlugin(useGSAP);

export default function RecommendationsReport({ result }: RecommendationsReportProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const urgentFindings = result.findings.filter(
    (f) => f.severity === 'critical' || f.severity === 'high'
  );
  const hardeningFindings = result.findings.filter(
    (f) => f.severity === 'medium' || f.severity === 'low'
  );
  const safeFindings = result.findings.filter((f) => f.severity === 'info');

  const actionableCount = urgentFindings.length + hardeningFindings.length;
  const formattedDate = new Date(result.scannedAt).toLocaleString();

  useGSAP(
    () => {
      gsap.from('.gsap-report-card', {
        y: 14,
        opacity: 0,
        duration: 0.4,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: reportRef, dependencies: [result.scanId] }
  );

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownReport(result);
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
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div
      ref={reportRef}
      className="space-y-8 print:space-y-6"
    >
      {/* Executive Report Header + Export Bar */}
      <div className="gsap-report-card rounded-3xl border border-white/10 bg-[#0B0D11]/90 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 print:border-neutral-300 print:bg-white print:text-black">
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 print:text-neutral-600">
            Client Recommendations Report
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white print:text-black">
            {result.targetHost} — Grade {result.grade} ({result.overallScore}/100)
          </h3>
          <p className="text-xs text-neutral-400 font-mono print:text-neutral-600">
            Scanned {formattedDate} • Stack: {result.frameworkDetected || 'Generic Web App'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-neutral-200 transition-all cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-neutral-300" />
            <span>Download (.md)</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Save PDF / Print</span>
          </button>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="gsap-report-card rounded-2xl border border-white/[0.08] bg-[#050608]/80 p-5 space-y-1.5 print:border-neutral-300 print:bg-neutral-50 print:text-black">
        <h4 className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 print:text-neutral-600">
          Executive Summary
        </h4>
        {actionableCount === 0 ? (
          <p className="text-sm text-emerald-300 leading-relaxed print:text-emerald-800">
            No actionable security hygiene issues were detected on {result.targetHost}. Public headers, client bundles, and endpoints align with baseline best practices.
          </p>
        ) : (
          <p className="text-sm text-neutral-200 leading-relaxed print:text-neutral-800">
            Found <span className="font-semibold text-white print:text-black">{actionableCount}</span> actionable{' '}
            {actionableCount === 1 ? 'recommendation' : 'recommendations'} for{' '}
            <span className="font-mono">{result.targetHost}</span>
            {urgentFindings.length > 0
              ? ` (${urgentFindings.length} urgent ${urgentFindings.length === 1 ? 'fix' : 'fixes'} and ${hardeningFindings.length} hardening ${hardeningFindings.length === 1 ? 'improvement' : 'improvements'}).`
              : ` (${hardeningFindings.length} hardening ${hardeningFindings.length === 1 ? 'improvement' : 'improvements'}, 0 critical/high leaks).`}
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
              <UrgentRecommendationCard
                key={finding.id + idx}
                finding={finding}
                index={idx}
                frameworkDetected={result.frameworkDetected}
              />
            ))}
          </div>
        </section>
      )}

      {/* Priority 2: Recommended Hardening (2-col Bento Grid) */}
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
              <HardeningBentoCard
                key={finding.id + idx}
                finding={finding}
                index={urgentFindings.length + idx}
                frameworkDetected={result.frameworkDetected}
              />
            ))}
          </div>
        </section>
      )}

      {/* Verified Safe (Compact 2-col Checklist) */}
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
                className="rounded-xl border border-white/[0.08] bg-[#0B0D11]/60 p-3.5 space-y-1 print:border-neutral-300 print:bg-white"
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
