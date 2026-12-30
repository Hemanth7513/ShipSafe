import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SsrfPlayground from '@/components/SsrfPlayground';
import ScoringSimulator from '@/components/ScoringSimulator';
import SpotlightCard from '@/components/SpotlightCard';
import Link from 'next/link';
import {
  ArrowLeft,
  Cpu,
  ShieldAlert,
  Eye,
  Lock,
  Binary,
  ArrowRight,
} from 'lucide-react';

const ARCH_PILLARS = [
  {
    icon: ShieldAlert,
    tag: 'Network Boundary',
    title: 'SSRF Guard & Anti-DNS Rebinding',
    specs: ['RFC 6890 & RFC 1918 Blocklist', 'Pre-flight DNS Lookup', 'Per-Redirect Hop Checks'],
    description:
      'Every target hostname is resolved before any request is sent and checked against CIDR blocklists covering loopback (127.0.0.0/8), private subnets (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16), and link-local metadata endpoints (169.254.169.254). Redirects are followed manually with the same IP check on every hop.',
  },
  {
    icon: Cpu,
    tag: 'Token Disambiguation',
    title: 'In-Memory BaaS JWT Inspection',
    specs: ['Supabase Claim Check', 'Zero-Network Decode', 'RLS Reminders'],
    description:
      'JWT payloads are unpacked in memory to check the role claim. Public Supabase anon tokens are logged as informational (0 deduction, reminding you to verify Row-Level Security), while service_role tokens are flagged as Critical (-40 points) because they bypass RLS.',
  },
  {
    icon: Binary,
    tag: 'Secret Detection',
    title: 'Shannon Entropy & Pattern Rules',
    specs: ['Entropy Threshold (H ≥ 3.6)', 'Mixed Alphanumeric Check', 'Placeholder Filtering'],
    description:
      'Regex rules for OpenAI, Stripe, Anthropic, AWS, GitHub, and Slack tokens are paired with Shannon entropy filtering and placeholder detection (e.g., YOUR_API_KEY_HERE) to avoid flagging normal code identifiers or sample strings.',
  },
  {
    icon: Eye,
    tag: 'False Positive Control',
    title: 'SPA Catch-All Route Filtering',
    specs: ['Content Signature Checks', 'MIME Inspection', 'HTML Fallback Rejection'],
    description:
      'Modern SPAs often return HTTP 200 HTML for missing routes like /.env or /.git/config. ShipSafe rejects HTML responses and verifies structural signatures (key=value lines for .env, [core] headers for .git/config, and version 3 JSON mappings for .js.map).',
  },
  {
    icon: Lock,
    tag: 'Transport & Cookies',
    title: 'Header & Cookie Hygiene Checks',
    specs: ['CSP & HSTS Audits', 'Framing & MIME Directives', 'Set-Cookie Flags'],
    description:
      'Response headers are audited for Content-Security-Policy (including unsafe-inline scripts), HSTS max-age, X-Frame-Options/frame-ancestors, X-Content-Type-Options, Referrer-Policy, wildcard CORS with credentials, and HttpOnly/Secure/SameSite cookie flags.',
  },
];

export default function ArchitecturePage() {
  return (
    <div className="min-h-screen text-neutral-100 flex flex-col selection:bg-white selection:text-black relative overflow-x-hidden">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 md:py-14 z-10 space-y-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs font-mono text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Auditor</span>
          </Link>

          <span className="text-xs font-mono text-neutral-500">
            System Architecture
          </span>
        </div>

        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs font-mono text-neutral-300">
            <Cpu className="h-3.5 w-3.5 text-white" />
            <span>Scanner Pipeline</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Passive Audit Architecture
          </h1>
          <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
            How ShipSafe enforces network boundaries, filters SPA false positives, and computes deterministic grades in memory.
          </p>
        </div>

        <SsrfPlayground />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ARCH_PILLARS.map((pillar, i) => {
            const Icon = pillar.icon;
            const isFullWidth = i === ARCH_PILLARS.length - 1;
            return (
              <SpotlightCard
                key={pillar.title}
                className={`${isFullWidth ? 'md:col-span-2' : ''} rounded-3xl border border-white/10 hover:border-white/20 bg-[#0B0D11]/90 backdrop-blur-2xl p-6 space-y-4 transition-colors shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] flex flex-col justify-between`}
              >
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="h-10 w-10 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-white shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-mono text-neutral-400 block">
                        0{i + 1} • {pillar.tag}
                      </span>
                      <h2 className="text-base font-bold text-white tracking-tight">
                        {pillar.title}
                      </h2>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.06]">
                  {pillar.specs.map((spec) => (
                    <span
                      key={spec}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-neutral-300"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </SpotlightCard>
            );
          })}
        </div>

        <ScoringSimulator />

        <SpotlightCard className="rounded-3xl border border-white/10 hover:border-white/20 bg-[#0B0D11]/90 backdrop-blur-2xl p-8 text-center space-y-4 max-w-2xl mx-auto transition-colors shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <h3 className="text-lg font-bold text-white tracking-tight">
            Run a Live Audit
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Test any public web application URL against this pipeline.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition-colors active:scale-[0.98]"
            >
              <span>Launch Auditor</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </SpotlightCard>
      </main>

      <Footer subtitle="System Architecture" />
    </div>
  );
}
