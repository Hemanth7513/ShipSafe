'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TerminalStepper from '@/components/TerminalStepper';
import ScoreCard from '@/components/ScoreCard';
import FindingCard from '@/components/FindingCard';
import RecommendationsReport from '@/components/RecommendationsReport';
import SpotlightCard from '@/components/SpotlightCard';
import MagneticButton from '@/components/ui/MagneticButton';
import GlassDropdown, { DropdownOption } from '@/components/ui/GlassDropdown';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  ScanResult,
  ScanProgressEvent,
  FindingCategory,
  FindingSeverity,
} from '@/lib/types/scan';
import {
  Shield,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  Check,
  SearchCode,
  Globe,
  Play,
  FileCode,
  KeyRound,
  Cpu,
  Lock,
  History,
  ChevronDown,
  ArrowUpDown,
} from 'lucide-react';

const SecurityCore3D = dynamic(() => import('@/components/ui/SecurityCore3D'), {
  ssr: false,
});

interface RecentScan {
  url: string;
  grade: string;
  score: number;
  timestamp: number;
}

type ResultsTabId = 'report' | 'all' | 'assets' | FindingCategory;
type FindingsSortMode = 'severity' | 'deduction' | 'category';
type AssetsSortMode = 'default' | 'size' | 'status';

const TAB_ORDER: ResultsTabId[] = [
  'report',
  'all',
  'secrets',
  'headers',
  'artifacts',
  'assets',
];

const SEVERITY_RANK: Record<FindingSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

const RECENT_SCANS_KEY = 'shipsafe_recent_scans';
const LAST_SCAN_SESSION_KEY = 'shipsafe_last_scan';

const CAPABILITY_ITEMS = [
  {
    icon: Lock,
    title: 'Headers & Cookies',
    desc: 'CSP, HSTS, CORS, framing, and HttpOnly / Secure / SameSite flags.',
  },
  {
    icon: KeyRound,
    title: 'Secrets & Entropy',
    desc: 'OpenAI, Stripe, Anthropic, AWS, GitHub, and Slack keys via H ≥ 3.6.',
  },
  {
    icon: Cpu,
    title: 'BaaS JWT Roles',
    desc: 'Distinguishes public anon tokens from critical service_role leaks.',
  },
  {
    icon: FileCode,
    title: 'SPA-Safe Artifacts',
    desc: 'Signature checks for /.env, /.env.local, /.git/config, /swagger.json, and .js.map.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTarget, setActiveTarget] = useState('');
  const [scanProgress, setScanProgress] = useState<ScanProgressEvent | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultsTabId>('report');
  const [tabDirection, setTabDirection] = useState(1);
  const [selectedFramework, setSelectedFramework] = useState<string>('auto');
  const [findingsSort, setFindingsSort] = useState<FindingsSortMode>('severity');
  const [assetsSort, setAssetsSort] = useState<AssetsSortMode>('default');
  const [recentScans, setRecentScans] = useState<RecentScan[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const { scrollY } = useScroll();
  const backdropParallaxY = useTransform(scrollY, [0, 600], [0, -28]);

  const handleReset = useCallback(() => {
    abortControllerRef.current?.abort();
    setResult(null);
    setLoading(false);
    setScanProgress(null);
    setUrl('');
    setError(null);
    setActiveTab('report');
    setSelectedFramework('auto');
    try {
      sessionStorage.removeItem(LAST_SCAN_SESSION_KEY);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const saveToRecentScans = useCallback((newScan: RecentScan) => {
    setRecentScans((prev) => {
      const filtered = prev.filter((s) => s.url !== newScan.url);
      const updated = [newScan, ...filtered].slice(0, 4);
      try {
        localStorage.setItem(RECENT_SCANS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const startScan = useCallback(
    async (targetUrl: string, isDemo = false) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setError(null);
      setLoading(true);
      setActiveTarget(targetUrl);
      setScanProgress({
        step: 'resolving_ssrf',
        message: 'Validating DNS resolution and enforcing SSRF boundary...',
        timestamp: Date.now(),
        progressPercent: 10,
      });

      try {
        const response = await fetch('/api/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            url: targetUrl,
            isDemo,
            confirmedOwnership: true,
            stream: true,
          }),
        });

        if (!response.ok) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error(errJson.error || 'Scan request failed.');
        }

        const contentType = response.headers.get('content-type') || '';
        let scanResult: ScanResult | null = null;

        if (contentType.includes('text/event-stream') && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const frames = buffer.split('\n\n');
            buffer = frames.pop() ?? '';

            for (const frame of frames) {
              if (!frame.trim()) continue;
              let eventName = 'message';
              const dataLines: string[] = [];

              for (const line of frame.split('\n')) {
                if (line.startsWith('event:')) {
                  eventName = line.slice(6).trim();
                } else if (line.startsWith('data:')) {
                  dataLines.push(line.slice(5).trim());
                }
              }

              const rawData = dataLines.join('\n');
              if (!rawData) continue;
              const parsed = JSON.parse(rawData);

              if (eventName === 'progress') {
                setScanProgress(parsed as ScanProgressEvent);
              } else if (eventName === 'result') {
                scanResult = parsed as ScanResult;
              } else if (eventName === 'error') {
                throw new Error(parsed.error || 'Scan execution failed.');
              }
            }
          }
        } else {
          scanResult = (await response.json()) as ScanResult;
        }

        if (!scanResult) {
          throw new Error('Scan ended without returning a result.');
        }

        setResult(scanResult);
        setActiveTab('report');
        setSelectedFramework('auto');

        try {
          sessionStorage.setItem(LAST_SCAN_SESSION_KEY, JSON.stringify(scanResult));
        } catch {
          // ignore
        }

        saveToRecentScans({
          url: targetUrl,
          grade: scanResult.grade,
          score: scanResult.overallScore,
          timestamp: Date.now(),
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        const msg = err instanceof Error ? err.message : 'An unexpected error occurred.';
        setError(msg);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setLoading(false);
          setScanProgress(null);
        }
      }
    },
    [saveToRecentScans]
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SCANS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentScans(
            parsed.filter(
              (item): item is RecentScan =>
                item &&
                typeof item.url === 'string' &&
                typeof item.grade === 'string' &&
                typeof item.score === 'number'
            )
          );
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pendingReset = sessionStorage.getItem('shipsafe_pending_reset') === 'true';
      if (pendingReset) {
        sessionStorage.removeItem('shipsafe_pending_reset');
        handleReset();
      } else {
        const params = new URLSearchParams(window.location.search);
        if (params.get('demo') === '1') {
          window.history.replaceState({}, '', '/');
          const demoUrl = 'https://demo-vibe-target.internal';
          setUrl(demoUrl);
          startScan(demoUrl, true);
        } else if (params.get('self') === '1') {
          window.history.replaceState({}, '', '/');
          const selfUrl = 'https://shipsafe.dev';
          setUrl(selfUrl);
          startScan(selfUrl, false);
        } else {
          try {
            const cachedResult = sessionStorage.getItem(LAST_SCAN_SESSION_KEY);
            if (cachedResult) {
              const parsed = JSON.parse(cachedResult) as ScanResult;
              if (
                parsed &&
                typeof parsed.scanId === 'string' &&
                typeof parsed.targetHost === 'string' &&
                typeof parsed.overallScore === 'number' &&
                typeof parsed.grade === 'string' &&
                Array.isArray(parsed.findings) &&
                Array.isArray(parsed.scannedAssets)
              ) {
                setResult(parsed);
                setUrl(parsed.targetUrl || '');
              }
            }
          } catch {
            // ignore corrupt session cache
          }
        }
      }
    }

    const onResetEvent = () => handleReset();
    const onRunDemoEvent = () => {
      const demoUrl = 'https://demo-vibe-target.internal';
      setUrl(demoUrl);
      startScan(demoUrl, true);
    };
    const onRunSelfEvent = () => {
      const selfUrl = 'https://shipsafe.dev';
      setUrl(selfUrl);
      startScan(selfUrl, false);
    };

    window.addEventListener('shipsafe:reset', onResetEvent);
    window.addEventListener('shipsafe:run-demo', onRunDemoEvent);
    window.addEventListener('shipsafe:run-self', onRunSelfEvent);

    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(
        document.activeElement?.tagName || ''
      );
      if (e.key === '/' && !isInput) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('shipsafe:reset', onResetEvent);
      window.removeEventListener('shipsafe:run-demo', onRunDemoEvent);
      window.removeEventListener('shipsafe:run-self', onRunSelfEvent);
    };
  }, [handleReset, startScan]);

  const clearRecentScans = () => {
    const previous = [...recentScans];
    setRecentScans([]);
    try {
      localStorage.removeItem(RECENT_SCANS_KEY);
    } catch {
      // ignore
    }
    toast('Scan history cleared', {
      action: {
        label: 'Undo',
        onClick: () => {
          setRecentScans(previous);
          try {
            localStorage.setItem(RECENT_SCANS_KEY, JSON.stringify(previous));
          } catch {
            // ignore
          }
        },
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Enter a public URL to audit, or choose Simulated Target below.');
      inputRef.current?.focus();
      return;
    }
    startScan(trimmed, false);
  };

  const handleDemoScan = () => {
    const demoUrl = 'https://demo-vibe-target.internal';
    setUrl(demoUrl);
    startScan(demoUrl, true);
  };

  const handleLiveSelfScan = () => {
    const selfUrl = 'https://shipsafe.dev';
    setUrl(selfUrl);
    startScan(selfUrl, false);
  };

  const handleSelectRecent = (recentUrl: string) => {
    setUrl(recentUrl);
    setError(null);
    inputRef.current?.focus();
  };

  const handleRerunRecent = (recentUrl: string) => {
    setUrl(recentUrl);
    const isDemo = recentUrl.includes('demo-vibe-target.internal');
    startScan(recentUrl, isDemo);
  };

  const handleCancelScan = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
    setScanProgress(null);
    toast('Audit cancelled');
  };

  const handleTabChange = (nextTab: ResultsTabId) => {
    if (nextTab === activeTab) return;
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    setTabDirection(nextIdx >= prevIdx ? 1 : -1);
    setActiveTab(nextTab);
  };

  const effectiveFramework =
    selectedFramework !== 'auto' ? selectedFramework : result?.frameworkDetected;

  const sortedFindings = useMemo(() => {
    if (!result) return [];
    const filtered = result.findings.filter((f) => {
      if (activeTab === 'all') return true;
      if (activeTab === 'secrets') return f.category === 'secrets' || f.category === 'baas';
      if (activeTab === 'headers')
        return f.category === 'headers' || f.category === 'cookies' || f.category === 'cors';
      return f.category === activeTab;
    });

    return [...filtered].sort((a, b) => {
      if (findingsSort === 'deduction') {
        return b.deduction - a.deduction || SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
      }
      if (findingsSort === 'category') {
        return (
          a.category.localeCompare(b.category) ||
          SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
        );
      }
      return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.deduction - a.deduction;
    });
  }, [result, activeTab, findingsSort]);

  const sortedAssets = useMemo(() => {
    if (!result) return [];
    const assets = [...result.scannedAssets];
    if (assetsSort === 'size') {
      return assets.sort((a, b) => b.sizeBytes - a.sizeBytes);
    }
    if (assetsSort === 'status') {
      return assets.sort((a, b) => a.status - b.status || a.type.localeCompare(b.type));
    }
    return assets;
  }, [result, assetsSort]);

  const recentDropdownItems: DropdownOption[] = recentScans.map((scan, idx) => {
    const host = scan.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    return {
      id: `${scan.url}-${idx}`,
      label: host,
      meta: `${scan.grade} (${scan.score})`,
      icon: <Globe className="h-3.5 w-3.5" />,
      onSelect: () => handleSelectRecent(scan.url),
      secondaryAction: {
        icon: <Play className="h-3 w-3" />,
        label: `Re-run audit for ${host}`,
        onSelect: () => handleRerunRecent(scan.url),
      },
    };
  });

  const isLocalOrBlockedError = Boolean(
    error && /(SSRF|local|internal|port|DNS|blocked)/i.test(error)
  );

  const sceneMode: 'idle' | 'scanning' | 'result' = result
    ? 'result'
    : loading
    ? 'scanning'
    : 'idle';

  return (
    <div className="min-h-screen text-neutral-100 flex flex-col selection:bg-white selection:text-black relative overflow-x-hidden">
      {/* Interactive 3D WebGL Telemetry Backdrop */}
      <motion.div
        className={`pointer-events-none fixed inset-x-0 top-12 flex justify-center z-0 transition-opacity duration-700 print:hidden ${
          sceneMode === 'result' ? 'opacity-25' : sceneMode === 'scanning' ? 'opacity-80' : 'opacity-55'
        }`}
        style={{
          y: backdropParallaxY,
          maskImage: 'radial-gradient(circle at 50% 45%, black 35%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 45%, black 35%, transparent 75%)',
        }}
      >
        <SecurityCore3D
          mode={sceneMode}
          grade={result?.grade}
          className="w-[340px] h-[340px] sm:w-[460px] sm:h-[460px]"
        />
      </motion.div>

      <div className="print:hidden">
        <Header />
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 md:py-10 z-10">
        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key="scan-results"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <ScoreCard
                result={result}
                onReset={handleReset}
                onViewReport={() => handleTabChange('report')}
                isReportView={activeTab === 'report'}
              />

              {/* Liquid Glass Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4 mb-6 print:hidden">
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl liquid-glass-pill">
                  {[
                    { id: 'report', label: 'Report' },
                    { id: 'all', label: `All (${result.findings.length})` },
                    {
                      id: 'secrets',
                      label: `Secrets (${result.findings.filter((f) => f.category === 'secrets' || f.category === 'baas').length})`,
                    },
                    {
                      id: 'headers',
                      label: `Headers (${result.findings.filter((f) => f.category === 'headers' || f.category === 'cookies' || f.category === 'cors').length})`,
                    },
                    {
                      id: 'artifacts',
                      label: `Artifacts (${result.findings.filter((f) => f.category === 'artifacts').length})`,
                    },
                    {
                      id: 'assets',
                      label: `Assets (${result.scannedAssets.length})`,
                    },
                  ].map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleTabChange(tab.id as ResultsTabId)}
                        className={`relative px-3.5 py-1.5 rounded-xl text-xs font-mono transition-colors shrink-0 cursor-pointer ${
                          isActive ? 'text-black font-bold' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeFilterPill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 bg-white rounded-xl shadow-md"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Contextual Sort / Stack Control on Non-Report Tabs */}
                {activeTab !== 'report' && (
                  <div className="flex items-center gap-2">
                    {activeTab === 'assets' ? (
                      <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl liquid-glass-well text-xs font-mono text-neutral-300">
                        <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
                        <select
                          aria-label="Sort inspected assets"
                          value={assetsSort}
                          onChange={(e) => setAssetsSort(e.target.value as AssetsSortMode)}
                          className="bg-transparent text-white outline-none cursor-pointer"
                        >
                          <option value="default" className="bg-[#0B0D11]">
                            Order: Scanned
                          </option>
                          <option value="size" className="bg-[#0B0D11]">
                            Sort: Largest Size
                          </option>
                          <option value="status" className="bg-[#0B0D11]">
                            Sort: HTTP Status
                          </option>
                        </select>
                      </label>
                    ) : (
                      <>
                        <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl liquid-glass-well text-xs font-mono text-neutral-300">
                          <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400" />
                          <select
                            aria-label="Sort findings"
                            value={findingsSort}
                            onChange={(e) => setFindingsSort(e.target.value as FindingsSortMode)}
                            className="bg-transparent text-white outline-none cursor-pointer"
                          >
                            <option value="severity" className="bg-[#0B0D11]">
                              Sort: Severity
                            </option>
                            <option value="deduction" className="bg-[#0B0D11]">
                              Sort: Score Impact
                            </option>
                            <option value="category" className="bg-[#0B0D11]">
                              Sort: Category
                            </option>
                          </select>
                        </label>

                        <label className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl liquid-glass-well text-xs font-mono text-neutral-300">
                          <span className="text-neutral-500">Stack:</span>
                          <select
                            aria-label="Target stack for AI prompts"
                            value={selectedFramework}
                            onChange={(e) => setSelectedFramework(e.target.value)}
                            className="bg-transparent text-white outline-none cursor-pointer"
                          >
                            <option value="auto" className="bg-[#0B0D11]">
                              Auto ({result.frameworkDetected || 'Generic'})
                            </option>
                            <option value="Next.js" className="bg-[#0B0D11]">
                              Next.js
                            </option>
                            <option value="Vite" className="bg-[#0B0D11]">
                              Vite / React
                            </option>
                            <option value="Express" className="bg-[#0B0D11]">
                              Express
                            </option>
                            <option value="Remix" className="bg-[#0B0D11]">
                              Remix
                            </option>
                          </select>
                        </label>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Directional Tab Slide Transitions */}
              <AnimatePresence mode="wait" custom={tabDirection}>
                {activeTab === 'report' ? (
                  <motion.div
                    key="tab-report"
                    custom={tabDirection}
                    initial={{ opacity: 0, x: tabDirection * 22 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: tabDirection * -22 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <RecommendationsReport
                      result={result}
                      selectedFramework={selectedFramework}
                      onFrameworkChange={setSelectedFramework}
                    />
                  </motion.div>
                ) : activeTab === 'assets' ? (
                  <motion.div
                    key="tab-assets"
                    custom={tabDirection}
                    initial={{ opacity: 0, x: tabDirection * 22 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: tabDirection * -22 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="rounded-2xl liquid-glass overflow-hidden"
                  >
                    <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-white">Inspected Public Assets</h3>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          Endpoints and bundles fetched during this passive audit.
                        </p>
                      </div>
                      <span className="text-xs font-mono text-neutral-400">
                        {sortedAssets.length} assets
                      </span>
                    </div>
                    {sortedAssets.length > 0 ? (
                      <motion.div layout className="divide-y divide-white/[0.06]">
                        {sortedAssets.map((asset, idx) => (
                          <motion.div
                            layout
                            key={asset.url + asset.type}
                            transition={{ duration: 0.2 }}
                            className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
                          >
                            <div className="flex items-center space-x-2.5 min-w-0">
                              <span className="px-2 py-0.5 rounded liquid-glass-well text-[10px] uppercase text-neutral-300 shrink-0">
                                {asset.type}
                              </span>
                              <span className="text-neutral-200 truncate" title={asset.url}>
                                {asset.url}
                              </span>
                            </div>
                            <div className="flex items-center space-x-3 shrink-0 text-[11px]">
                              <span
                                className={`px-2 py-0.5 rounded border ${
                                  asset.status >= 200 && asset.status < 300
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                    : 'bg-white/[0.04] text-neutral-400 border-white/10'
                                }`}
                              >
                                HTTP {asset.status}
                              </span>
                              <span className="text-neutral-400 w-16 text-right">
                                {formatBytes(asset.sizeBytes)}
                              </span>
                              <span className="sr-only">#{idx + 1}</span>
                            </div>
                          </motion.div>
                        ))}
                      </motion.div>
                    ) : (
                      <div className="p-8 text-center text-xs text-neutral-400">
                        No assets recorded for this scan.
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={`tab-${activeTab}`}
                    custom={tabDirection}
                    initial={{ opacity: 0, x: tabDirection * 22 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: tabDirection * -22 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {sortedFindings.length > 0 ? (
                      <motion.div layout className="space-y-4">
                        {sortedFindings.map((finding, idx) => (
                          <FindingCard
                            key={`${finding.id}-${finding.assetUrl || ''}-${idx}`}
                            finding={finding}
                            index={idx}
                            frameworkDetected={effectiveFramework}
                          />
                        ))}
                      </motion.div>
                    ) : (
                      <div className="text-center py-16 liquid-glass-well rounded-3xl">
                        <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                        <h3 className="text-base font-semibold text-white">No Issues Found</h3>
                        <p className="text-xs text-neutral-400 mt-1">
                          Nothing flagged in this category.
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : loading ? (
            <motion.div
              key="scan-loading"
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="py-12"
            >
              <div className="text-center mb-6 space-y-2">
                <span className="text-xs font-mono px-3.5 py-1 rounded-full liquid-glass-pill text-neutral-300 inline-flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Passive Inspection Active</span>
                </span>
                <h2 className="text-2xl font-bold text-white tracking-tight break-all">
                  Auditing {activeTarget}
                </h2>
              </div>
              <TerminalStepper
                targetUrl={activeTarget}
                progress={scanProgress}
                onCancel={handleCancelScan}
              />
            </motion.div>
          ) : (
            <motion.div
              key="scan-hero"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-8 md:space-y-10"
            >
              <div className="text-center space-y-2.5 max-w-2xl mx-auto pt-2">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full liquid-glass-pill text-xs font-mono text-neutral-300">
                  <SearchCode className="h-3.5 w-3.5 text-white" />
                  <span>Passive Security Hygiene Auditor</span>
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight bg-gradient-to-b from-white via-neutral-100 to-neutral-400 bg-clip-text text-transparent leading-tight">
                  Ship Fast. Audit Faster.
                </h1>

                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-lg mx-auto">
                  Read-only HTTP security check for modern web apps. Inspects headers, client bundles, and exposed build artifacts without storing target data.
                </p>
              </div>

              <div className="max-w-2xl mx-auto space-y-4">
                <SpotlightCard
                  borderBeamColor="rgba(255, 255, 255, 0.45)"
                  borderBeamDurationSec={9}
                  className="rounded-2xl liquid-glass hover:border-white/25 p-5 sm:p-6 transition-colors"
                >
                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono text-neutral-300">
                        <label htmlFor="target-url-input">Target Web Application URL</label>
                        <span className="text-[11px] text-neutral-500 hidden sm:inline">
                          Public HTTP / HTTPS
                        </span>
                      </div>

                      <div className="relative flex items-center h-12 w-full rounded-xl liquid-glass-well p-1.5 pl-3.5 focus-within:border-white/45 focus-within:ring-1 focus-within:ring-white/20 transition-colors">
                        <Globe className="h-4 w-4 text-neutral-400 shrink-0 mr-2.5" />
                        <input
                          id="target-url-input"
                          ref={inputRef}
                          type="text"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          aria-label="Target Web Application URL"
                          placeholder="https://your-app.com"
                          className="flex-1 h-full bg-transparent text-xs sm:text-sm text-white placeholder-neutral-500 font-mono outline-none border-none pr-2"
                        />
                        <span className="hidden sm:inline-block text-[10px] font-mono text-neutral-500 bg-white/[0.04] border border-white/10 px-2 py-0.5 rounded mr-2 pointer-events-none shrink-0">
                          /
                        </span>
                        <MagneticButton
                          type="submit"
                          disabled={loading}
                          className="h-full px-4 sm:px-5 rounded-lg bg-white hover:bg-neutral-200 text-black font-semibold text-xs sm:text-sm flex items-center space-x-1.5 transition-colors shrink-0 cursor-pointer"
                        >
                          <Shield className="h-3.5 w-3.5" />
                          <span>Audit Target</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </MagneticButton>
                      </div>
                    </div>

                    {/* Uncluttered Samples & Single Recent Dropdown */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] font-mono">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-neutral-500 mr-0.5">Samples:</span>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={handleDemoScan}
                          className="px-2.5 py-1 rounded-lg liquid-glass-well hover:border-white/25 text-neutral-300 hover:text-white transition-colors flex items-center space-x-1.5 cursor-pointer"
                        >
                          <Terminal className="h-3 w-3 text-neutral-400" />
                          <span>Simulated Target</span>
                          <span className="text-[9px] px-1 py-0.5 rounded bg-white/[0.06] text-neutral-300 border border-white/10">
                            Grade F
                          </span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={handleLiveSelfScan}
                          className="px-2.5 py-1 rounded-lg liquid-glass-well hover:border-white/25 text-neutral-300 hover:text-white transition-colors flex items-center space-x-1.5 cursor-pointer"
                        >
                          <Shield className="h-3 w-3 text-neutral-400" />
                          <span>Self-Inspection</span>
                          <span className="text-[9px] px-1 py-0.5 rounded bg-white/[0.06] text-neutral-300 border border-white/10">
                            Grade A
                          </span>
                        </motion.button>
                      </div>

                      {recentScans.length > 0 && (
                        <GlassDropdown
                          trigger={
                            <span className="inline-flex items-center space-x-1.5">
                              <History className="h-3 w-3 text-neutral-400" />
                              <span>Recent ({recentScans.length})</span>
                              <ChevronDown className="h-3 w-3 opacity-70" />
                            </span>
                          }
                          triggerClassName="px-2.5 py-1 rounded-lg liquid-glass-well hover:border-white/25 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                          items={recentDropdownItems}
                          footerAction={{
                            label: 'Clear History',
                            onSelect: clearRecentScans,
                          }}
                        />
                      )}
                    </div>

                    {error && (
                      <div
                        role="alert"
                        aria-live="polite"
                        className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="flex items-start space-x-2">
                          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <span>{error}</span>
                            {isLocalOrBlockedError && (
                              <p className="text-[11px] text-red-300/80">
                                Localhost and private IPs are blocked by SSRF policy. Use a public preview URL or test the demo target.
                              </p>
                            )}
                          </div>
                        </div>
                        {isLocalOrBlockedError && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={handleDemoScan}
                            className="self-start sm:self-center shrink-0 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-mono transition-colors cursor-pointer"
                          >
                            Try Simulated Target
                          </motion.button>
                        )}
                      </div>
                    )}
                  </form>
                </SpotlightCard>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <span className="inline-flex items-center space-x-1.5 text-[11px] font-mono text-neutral-300 px-3 py-1 rounded-full liquid-glass-pill">
                    <Check className="h-3 w-3 text-neutral-300" />
                    <span>Secret &amp; JWT Disambiguation</span>
                  </span>
                  <span className="inline-flex items-center space-x-1.5 text-[11px] font-mono text-neutral-300 px-3 py-1 rounded-full liquid-glass-pill">
                    <Check className="h-3 w-3 text-neutral-300" />
                    <span>In-Memory Execution</span>
                  </span>
                  <span className="inline-flex items-center space-x-1.5 text-[11px] font-mono text-neutral-300 px-3 py-1 rounded-full liquid-glass-pill">
                    <Shield className="h-3 w-3 text-neutral-300" />
                    <span>OWASP ASVS v4.0 Aligned</span>
                  </span>
                </div>
              </div>

              {/* Compact 4-Card Liquid Glass Capability Strip */}
              <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                {CAPABILITY_ITEMS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: idx * 0.05 }}
                      className="rounded-2xl liquid-glass-well hover:border-white/20 p-4 space-y-1.5 transition-colors"
                    >
                      <div className="flex items-center space-x-2 text-white">
                        <Icon className="h-3.5 w-3.5 text-neutral-300 shrink-0" />
                        <h2 className="text-xs font-semibold tracking-tight">{item.title}</h2>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-relaxed">{item.desc}</p>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
