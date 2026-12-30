'use client';

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion, useScroll, useMotionValueEvent } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

/**
 * Floating Liquid Glass "Back to Top" capsule shown only after scrolling > 360px.
 * Positioned bottom-center so it never collides with bottom-right Sonner toasts.
 */
export default function ScrollToTop() {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const shouldShow = latest > 360;
    if (shouldShow !== visible) {
      setVisible(shouldShow);
    }
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.scrollY > 360) {
      setVisible(true);
    }
  }, []);

  const scrollToTop = () => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="scroll-to-top"
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll back to top"
          initial={{ opacity: 0, y: 14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 print:hidden inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full liquid-glass text-xs font-mono text-neutral-200 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
        >
          <ArrowUp className="h-3.5 w-3.5 text-neutral-300" />
          <span>Top</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
