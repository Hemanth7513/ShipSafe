'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Terminal, Search } from 'lucide-react';
import { motion, useScroll, useSpring, useMotionValueEvent } from 'framer-motion';
import Logo from './Logo';
import MorphIcon from './ui/MorphIcon';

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
  const [hasScrolled, setHasScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const { scrollY, scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 12;
    if (next !== hasScrolled) {
      setHasScrolled(next);
    }
  });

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

  const openCommandMenu = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('shipsafe:open-cmdk'));
    }
  };

  return (
    <header
      ref={headerRef}
      className="w-full border-b border-white/[0.08] bg-black/65 backdrop-blur-2xl backdrop-saturate-150 sticky top-0 z-40"
    >
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          onClick={handleAuditorClick}
          className="hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
        >
          <Logo size="md" />
        </Link>

        {/* Desktop Floating Liquid Glass Nav Pill */}
        <nav className="hidden md:flex items-center space-x-1 p-1 rounded-full liquid-glass-pill relative">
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

        {/* Right Actions: Cmd+K + Sandbox + Mobile Toggle */}
        <div className="flex items-center space-x-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={openCommandMenu}
            aria-label="Open command menu"
            title="Command Menu (Ctrl/Cmd + K)"
            className="hidden sm:inline-flex items-center space-x-1.5 text-xs font-mono text-neutral-300 hover:text-white px-2.5 py-1.5 rounded-xl liquid-glass-well hover:border-white/20 transition-colors cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 text-neutral-400" />
            <kbd className="text-[10px] text-neutral-400">⌘K</kbd>
          </motion.button>

          <Link
            href="/demo-target"
            className="flex items-center space-x-1.5 text-xs font-mono text-neutral-300 hover:text-white px-3 py-1.5 rounded-xl liquid-glass-well hover:border-white/20 transition-colors"
          >
            <Terminal className="h-3.5 w-3.5 text-neutral-400" />
            <span className="hidden sm:inline">Sandbox</span>
          </Link>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl liquid-glass-well text-neutral-300 hover:text-white transition-colors"
            aria-label="Toggle navigation menu"
          >
            <MorphIcon iconKey={mobileMenuOpen ? 'close' : 'menu'}>
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </MorphIcon>
          </motion.button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-white/[0.08] liquid-glass px-4 py-3 space-y-1">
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
                className={`block px-3 py-2 rounded-xl text-xs font-mono transition-colors ${
                  isActive
                    ? 'bg-white text-black font-semibold'
                    : 'text-neutral-300 hover:bg-white/[0.07]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}

      {/* Subtle Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: smoothProgress,
          transformOrigin: '0% 50%',
          opacity: hasScrolled ? 1 : 0,
        }}
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-white/30 via-white/70 to-emerald-400/80 transition-opacity duration-200"
      />
    </header>
  );
}
