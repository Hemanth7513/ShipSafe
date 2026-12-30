import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FaqSection from '@/components/FaqSection';
import Link from 'next/link';
import { ArrowLeft, Shield, ArrowRight } from 'lucide-react';

export default function FaqPage() {
  return (
    <div className="min-h-screen text-neutral-100 flex flex-col selection:bg-white selection:text-black relative overflow-x-hidden">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 md:py-14 z-10 space-y-10">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs font-mono text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Auditor</span>
          </Link>

          <span className="text-xs font-mono text-neutral-500">
            Documentation &amp; FAQ
          </span>
        </div>

        <FaqSection />

        <div className="flex justify-center pt-2">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-xs font-semibold text-black bg-white hover:bg-neutral-200 px-5 py-2.5 rounded-xl transition-colors active:scale-[0.98]"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Run Security Audit</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </main>

      <Footer subtitle="Documentation & FAQ" />
    </div>
  );
}
