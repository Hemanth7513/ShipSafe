interface FooterProps {
  subtitle?: string;
}

export default function Footer({ subtitle = 'Passive Security Hygiene Auditor' }: FooterProps) {
  return (
    <footer className="w-full border-t border-white/[0.08] bg-black/70 backdrop-blur-xl py-5 mt-14 text-xs text-neutral-500 font-mono z-10 print:hidden">
      <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <span>ShipSafe • {subtitle}</span>
        <span className="text-neutral-500">
          Read-Only In-Memory Audit • OWASP Top 10 (2021) &amp; ASVS v4.0
        </span>
      </div>
    </footer>
  );
}
