import Link from 'next/link';
import { ArrowLeft, Play } from 'lucide-react';

export default function DemoTargetPage() {
  return (
    <div className="min-h-screen text-neutral-100 flex flex-col items-center justify-center p-6 selection:bg-white selection:text-black">
      <div className="max-w-xl w-full bg-[#0B0D11]/90 border border-white/10 rounded-2xl p-8 backdrop-blur-2xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]">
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
          Running &ldquo;Simulated Target&rdquo; executes a canned Grade D scan representing common deployment mistakes without making external network requests.
        </p>

        <div className="space-y-3 bg-[#050608] rounded-xl p-4 border border-white/[0.08] font-mono text-xs text-neutral-300">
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

        <div className="mt-8 pt-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg border border-white/10 hover:bg-white/[0.06] text-neutral-300 hover:text-white text-xs font-medium transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Auditor</span>
          </Link>
          <Link
            href="/?demo=1"
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-white hover:bg-neutral-200 text-black text-xs font-semibold transition-colors active:scale-[0.98]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Run Simulated Scan</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
