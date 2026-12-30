'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Terminal } from 'lucide-react';
import { motion } from 'framer-motion';
import Logo from './Logo';

const NAV_ITEMS = [
  { href: '/', label: 'Auditor' },
  { href: '/vulnerabilities', label: 'Vulnerabilities' },
  { href: '/architecture', label: 'Architecture' },
  { href: '/protocol', label: 'Protocol' },
  { href: '/faq', label: 'FAQ' },
];

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [mobileMenuOpen]);

  const handleAuditorClick = () => {
    if (pathname === '/') {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('shipsafe:reset'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (typeof window !== 'undefined') {
      sessionStorage.setItem('shipsafe_pending_reset', 'true');
    }
  };

  return (
    <header
      ref={headerRef}
      className="w-full border-b border-white/[0.08] bg-black/85 backdrop-blur-2xl sticky top-0 z-40"
    >
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link
          href="/"
          onClick={handleAuditorClick}
          className="hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
        >
          <Logo size="md" />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-1 p-1 rounded-full bg-white/[0.03] border border-white/[0.08] relative">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={item.href === '/' ? handleAuditorClick : undefined}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-mono transition-colors ${
                  isActive ? 'text-black font-semibold' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="navbar-active-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 bg-white rounded-full shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Sandbox Link & Mobile Menu Toggle */}
        <div className="flex items-center space-x-2">
          <Link
            href="/demo-target"
            className="flex items-center space-x-1.5 text-xs font-mono text-neutral-300 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/[0.06] transition-colors"
          >
            <Terminal className="h-3.5 w-3.5 text-neutral-400" />
            <span className="hidden sm:inline">Sandbox</span>
          </Link>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg bg-white/[0.04] border border-white/10 text-neutral-400 hover:text-white transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-white/[0.08] bg-[#0B0D11]/95 backdrop-blur-2xl px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (item.href === '/') handleAuditorClick();
                  setMobileMenuOpen(false);
                }}
                className={`block px-3 py-2 rounded-lg text-xs font-mono transition-colors ${
                  isActive
                    ? 'bg-white text-black font-semibold'
                    : 'text-neutral-300 hover:bg-white/[0.05]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
