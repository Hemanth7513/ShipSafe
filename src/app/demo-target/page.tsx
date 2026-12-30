import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Play } from 'lucide-react';

export default function DemoTargetPage() {
  return (
    <div className="min-h-screen text-neutral-100 flex flex-col selection:bg-white selection:text-black relative overflow-x-hidden">
      <Header />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 z-10">
        <div className="max-w-xl w-full liquid-glass rounded-3xl p-8">
          <div className="flex items-center space-x-2.5 mb-4">
            <span className="h-2 w-2 rounded-full bg-white" />
            <span className="text-xs font-mono uppercase tracking-wider text-neutral-400 font-semibold">
              Demo Target Profile
            </span>
          </div>

          <h1 className="text-2xl font-bold text-white mb-2 tracking-tight">
            Simulated Target Breakdown
          </h1>
          <p className="text-neutral-400 text-xs mb-6 leading-relaxed">
            Running &ldquo;Simulated Target&rdquo; executes a canned Grade F (6/100) scan representing common deployment mistakes without making external network requests.
          </p>

          <div className="space-y-3 liquid-glass-well rounded-2xl p-4 font-mono text-xs text-neutral-300">
            <div className="flex justify-between border-b border-white/[0.06] pb-2 gap-4">
              <span className="text-neutral-500">Target Profile:</span>
              <span className="text-white font-medium text-right">Next.js (App Router)</span>
            </div>
            <div className="flex justify-between border-b border-white/[0.06] pb-2 gap-4">
              <span className="text-neutral-500">Finding 1 (Critical):</span>
              <span className="text-red-400 font-semibold text-right">Supabase service_role JWT (-40 pts)</span>
            </div>
            <div className="flex justify-between border-b border-white/[0.06] pb-2 gap-4">
              <span className="text-neutral-500">Finding 2 (High):</span>
              <span className="text-orange-400 text-right">Exposed .js.map source map (-25 pts)</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Finding 3 (Medium/Low):</span>
              <span className="text-amber-400 text-right">Missing CSP (-12), HSTS (-12), nosniff (-5)</span>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/[0.06] flex justify-end">
            <Link
              href="/?demo=1"
              className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition-colors active:scale-[0.98]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run Simulated Scan</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer subtitle="Demo Sandbox Profile" />
    </div>
  );
}
