import Link from 'next/link';

interface FooterProps {
  subtitle?: string;
}

export default function Footer({ subtitle = 'Passive Security Hygiene Auditor' }: FooterProps) {
  return (
    <footer className="w-full border-t border-white/[0.08] bg-black/80 py-6 mt-14 text-xs text-neutral-500 font-mono z-10 print:hidden">
      <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>ShipSafe • {subtitle}</span>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-neutral-400">
          <Link href="/" className="hover:text-white transition-colors">Auditor</Link>
          <Link href="/vulnerabilities" className="hover:text-white transition-colors">Vulnerabilities</Link>
          <Link href="/architecture" className="hover:text-white transition-colors">Architecture</Link>
          <Link href="/protocol" className="hover:text-white transition-colors">Protocol</Link>
          <Link href="/faq" className="hover:text-white transition-colors">FAQ</Link>
          <Link href="/demo-target" className="hover:text-white transition-colors">Sandbox</Link>
        </nav>
      </div>
    </footer>
  );
}
