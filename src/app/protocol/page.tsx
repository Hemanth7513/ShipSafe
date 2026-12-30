'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SpotlightCard from '@/components/SpotlightCard';
import MorphIcon from '@/components/ui/MorphIcon';
import { copyToClipboard } from '@/lib/utils/clipboard';
import Link from 'next/link';
import {
  ArrowLeft,
  ListChecks,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Shield,
  AlertCircle,
  Copy,
  Check,
  CheckCheck,
} from 'lucide-react';

type ChecklistGroup = 'code' | 'runtime';

interface ChecklistItem {
  id: string;
  title: string;
  category: string;
  group: ChecklistGroup;
  description: string;
  recommendation: string;
  owasp: string;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'rls',
    title: 'Row-Level Security (RLS) Active on All Tables',
    category: 'Database / BaaS',
    group: 'code',
    description:
      'Enable RLS across all Supabase and PostgreSQL tables so public anon keys cannot read or modify unauthorized rows.',
    recommendation:
      'Run `ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;` and add explicit SELECT/INSERT policies.',
    owasp: 'A01: Broken Access Control',
  },
  {
    id: 'sourcemaps',
    title: 'Production JavaScript Source Maps Disabled',
    category: 'Bundles & Build Artifacts',
    group: 'code',
    description:
      'Ensure production bundles do not publish `.js.map` files exposing unminified source code and internal routes.',
    recommendation:
      'Set `productionBrowserSourceMaps: false` in `next.config.mjs` or `build.sourcemap = false` in `vite.config.ts`.',
    owasp: 'A05: Security Misconfiguration',
  },
  {
    id: 'env_prefix',
    title: 'Environment Variable Prefix Isolation',
    category: 'Secrets & Cryptography',
    group: 'code',
    description:
      'Never prefix database URLs, service role keys, or webhook secrets with public client prefixes (`NEXT_PUBLIC_` or `VITE_`).',
    recommendation: 'Audit `.env` variables so secrets stay strictly on server runtimes.',
    owasp: 'A07: Identification & Authentication Failures',
  },
  {
    id: 'csp',
    title: 'Content-Security-Policy (CSP) Configured',
    category: 'Headers & Framing',
    group: 'runtime',
    description:
      'Restrict script execution origins and frame ancestors to reduce XSS and clickjacking exposure.',
    recommendation:
      'Configure CSP headers in middleware or server config with explicit `script-src` and `frame-ancestors` directives.',
    owasp: 'A05: Security Misconfiguration',
  },
  {
    id: 'hsts',
    title: 'HSTS with 2-Year Max-Age & Preload',
    category: 'Transport Security',
    group: 'runtime',
    description:
      'Prevent protocol downgrade and SSL-stripping attacks across root and subdomains.',
    recommendation:
      'Set `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` on HTTPS responses.',
    owasp: 'A02: Cryptographic Failures',
  },
  {
    id: 'ratelimit',
    title: 'API Mutation Route Rate Limiting',
    category: 'Application Logic',
    group: 'runtime',
    description:
      'Protect authentication, password reset, and expensive AI endpoints against automated abuse.',
    recommendation:
      'Apply a sliding-window rate limiter per IP or user on sensitive mutation routes.',
    owasp: 'A04: Insecure Design',
  },
  {
    id: 'cors',
    title: 'Explicit Origin CORS Restrictions',
    category: 'API Security',
    group: 'runtime',
    description:
      'Avoid combining wildcard `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true`.',
    recommendation: 'Validate the `Origin` header against an explicit allowlist.',
    owasp: 'A01: Broken Access Control',
  },
];

const STORAGE_KEY = 'shipsafe_launch_checklist';

export default function ProtocolPage() {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const [selectedGroup, setSelectedGroup] = useState<'all' | ChecklistGroup>('all');
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setCheckedIds(parsed.filter((x): x is string => typeof x === 'string'));
        }
      }
    } catch {
      // ignore
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const persistIds = (ids: string[]) => {
    setCheckedIds(ids);
    try {
      if (ids.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
      }
    } catch {
      // ignore
    }
  };

  const toggleItem = (id: string) => {
    const next = checkedIds.includes(id)
      ? checkedIds.filter((item) => item !== id)
      : [...checkedIds, id];
    persistIds(next);
  };

  const handleVerifyAll = () => {
    const allIds = CHECKLIST_ITEMS.map((i) => i.id);
    persistIds(allIds);
    toast.success('All 7 checkpoints verified');
  };

  const handleReset = () => {
    const previous = [...checkedIds];
    persistIds([]);
    toast('Checklist progress cleared', {
      action: {
        label: 'Undo',
        onClick: () => persistIds(previous),
      },
    });
  };

  const handleCopyAttestation = async () => {
    const lines = [
      '# ShipSafe Pre-Launch Security Checklist',
      `*Generated: ${new Date().toISOString()}*`,
      `*Status: ${checkedIds.length} of ${CHECKLIST_ITEMS.length} verified (${Math.round((checkedIds.length / CHECKLIST_ITEMS.length) * 100)}%)*`,
      '',
      ...CHECKLIST_ITEMS.map((item) => {
        const mark = checkedIds.includes(item.id) ? '[x]' : '[ ]';
        return `- ${mark} **${item.title}** (${item.owasp})\n  Category: ${item.category}\n  Fix: ${item.recommendation}`;
      }),
    ];
    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) {
      setCopied(true);
      toast.success('Checklist markdown copied');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Clipboard access unavailable');
    }
  };

  const total = CHECKLIST_ITEMS.length;
  const completed = checkedIds.length;
  const percentage = Math.round((completed / total) * 100);

  const filteredItems =
    selectedGroup === 'all'
      ? CHECKLIST_ITEMS
      : CHECKLIST_ITEMS.filter((i) => i.group === selectedGroup);

  return (
    <div className="min-h-screen text-neutral-100 flex flex-col selection:bg-white selection:text-black relative overflow-x-hidden">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 md:py-14 z-10 space-y-10">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs font-mono text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Auditor</span>
          </Link>

          <span className="text-xs font-mono text-neutral-500">Pre-Launch Checklist</span>
        </div>

        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full liquid-glass-pill text-xs font-mono text-neutral-300">
            <ListChecks className="h-3.5 w-3.5 text-white" />
            <span>Pre-Deployment Hygiene</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Pre-Launch Security Protocol
          </h1>
          <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
            Verify baseline security controls before shipping to production. Progress is saved locally in your browser.
          </p>
        </div>

        <SpotlightCard className="rounded-3xl liquid-glass hover:border-white/25 p-6 md:p-8 space-y-5 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-xl liquid-glass-well flex items-center justify-center text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-tight">Checklist Progress</h2>
                <span className="text-xs font-mono text-neutral-400">
                  {completed} of {total} verified ({percentage}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                layout
                whileTap={{ scale: 0.97 }}
                onClick={handleCopyAttestation}
                className="text-xs font-mono text-neutral-300 hover:text-white flex items-center space-x-1.5 px-3 py-1.5 rounded-xl liquid-glass-well hover:border-white/25 transition-colors cursor-pointer"
                title="Copy checklist markdown for pull requests"
              >
                <MorphIcon iconKey={copied ? 'check' : 'copy'}>
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </MorphIcon>
                <span>{copied ? 'Copied MD' : 'Copy Markdown'}</span>
              </motion.button>

              {completed < total && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleVerifyAll}
                  className="text-xs font-mono text-neutral-300 hover:text-white flex items-center space-x-1.5 px-3 py-1.5 rounded-xl liquid-glass-well hover:border-white/25 transition-colors cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Verify All</span>
                </motion.button>
              )}

              {completed > 0 && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleReset}
                  className="text-xs font-mono text-neutral-400 hover:text-white flex items-center space-x-1.5 px-3 py-1.5 rounded-xl liquid-glass-well hover:border-white/25 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </motion.button>
              )}
            </div>
          </div>

          <div className="h-2.5 w-full liquid-glass-well rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${
                percentage === 100
                  ? 'bg-emerald-400'
                  : percentage >= 50
                  ? 'bg-white'
                  : 'bg-neutral-500'
              }`}
              initial={false}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </SpotlightCard>

        {/* Decluttered 3-Group Filter Pill Bar */}
        <div className="inline-flex items-center space-x-1 p-1 rounded-2xl liquid-glass-pill">
          {[
            { id: 'all', label: `All (${total})` },
            { id: 'code', label: 'Code & Secrets (3)' },
            { id: 'runtime', label: 'Runtime & Headers (4)' },
          ].map((tab) => {
            const active = selectedGroup === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedGroup(tab.id as 'all' | ChecklistGroup)}
                className={`relative px-3.5 py-1.5 rounded-xl text-xs font-mono transition-colors cursor-pointer ${
                  active ? 'text-black font-semibold' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="protocolGroupPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-white rounded-xl"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const isChecked = mounted && checkedSet.has(item.id);
            return (
              <motion.button
                layout
                type="button"
                key={item.id}
                whileTap={{ scale: 0.99 }}
                onClick={() => toggleItem(item.id)}
                className={`w-full text-left cursor-pointer group rounded-2xl p-5 transition-colors select-none flex flex-col justify-between gap-4 ${
                  isChecked
                    ? 'liquid-glass border-emerald-500/35'
                    : 'liquid-glass-well hover:border-white/20'
                }`}
              >
                <div className="flex items-start space-x-3.5">
                  <div className="pt-0.5 shrink-0">
                    <div
                      className={`h-5 w-5 rounded-md flex items-center justify-center border transition-colors ${
                        isChecked
                          ? 'bg-emerald-400 border-emerald-400 text-black'
                          : 'border-white/30 group-hover:border-white/60 bg-transparent'
                      }`}
                    >
                      {isChecked && <CheckCircle2 className="h-4 w-4 text-black stroke-[3]" />}
                    </div>
                  </div>

                  <div className="flex-1 space-y-2">
                    <span
                      className={`text-sm font-semibold leading-snug block transition-colors ${
                        isChecked ? 'text-neutral-400 line-through' : 'text-white'
                      }`}
                    >
                      {item.title}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-neutral-400">
                        {item.category}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-500">{item.owasp}</span>
                    </div>

                    <p className="text-xs text-neutral-400 leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <div className="w-full text-[11px] font-mono text-neutral-300 bg-black/40 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-neutral-400 font-semibold">Fix: </span>
                  {item.recommendation}
                </div>
              </motion.button>
            );
          })}
        </motion.div>

        <div className="flex items-center justify-between p-4 rounded-xl liquid-glass-well text-xs text-neutral-400">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-neutral-400" />
            <span>Progress saved in local browser storage</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs text-white hover:underline font-mono"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Run Auditor</span>
          </Link>
        </div>
      </main>

      <Footer subtitle="Pre-Launch Protocol" />
    </div>
  );
}
