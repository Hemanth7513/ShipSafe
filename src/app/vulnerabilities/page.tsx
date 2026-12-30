import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CodeDiffInspector from '@/components/CodeDiffInspector';
import JwtDisambiguator from '@/components/JwtDisambiguator';
import SpotlightCard from '@/components/SpotlightCard';
import Link from 'next/link';
import { ArrowLeft, Shield, SearchCode } from 'lucide-react';

export default function VulnerabilitiesPage() {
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
            Vulnerability Analysis Lab
          </span>
        </div>

        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs font-mono text-neutral-300">
            <SearchCode className="h-3.5 w-3.5 text-white" />
            <span>Secret &amp; Token Inspection</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Vulnerability Analysis Lab
          </h1>
          <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
            Inspect how ShipSafe disambiguates BaaS tokens in memory and compares vulnerable client patterns against server-isolated fixes.
          </p>
        </div>

        <JwtDisambiguator />

        <CodeDiffInspector />

        <SpotlightCard className="rounded-3xl border border-white/10 hover:border-white/20 bg-[#0B0D11]/90 backdrop-blur-2xl p-8 text-center space-y-4 max-w-2xl mx-auto transition-colors shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <h3 className="text-lg font-bold text-white tracking-tight">
            Audit Your Web Application
          </h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Check your public URL for exposed client tokens, source maps, and missing HTTP headers.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition-colors active:scale-[0.98]"
            >
              <Shield className="h-4 w-4 text-black" />
              <span>Open Auditor</span>
            </Link>
          </div>
        </SpotlightCard>
      </main>

      <Footer subtitle="Vulnerability Analysis Lab" />
    </div>
  );
}
