import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CodeDiffInspector from '@/components/CodeDiffInspector';
import JwtDisambiguator from '@/components/JwtDisambiguator';
import { SearchCode } from 'lucide-react';

export default function VulnerabilitiesPage() {
  return (
    <div className="min-h-screen text-neutral-100 flex flex-col selection:bg-white selection:text-black relative overflow-x-hidden">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 md:py-14 z-10 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full liquid-glass-pill text-xs font-mono text-neutral-300">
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
      </main>

      <Footer subtitle="Vulnerability Analysis Lab" />
    </div>
  );
}
