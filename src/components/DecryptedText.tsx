'use client';

import React, { useEffect, useState, useRef } from 'react';

interface DecryptedTextProps {
  text: string;
  className?: string;
  speedMs?: number;
  animateOn?: 'mount' | 'hover';
}

const CIPHER_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_-+';

/**
 * Cryptographic scramble-to-clear text reveal for security telemetry and headings.
 * Renders full text on SSR without hiding content behind opacity: 0.
 */
export default function DecryptedText({
  text,
  className = '',
  speedMs = 26,
  animateOn = 'mount',
}: DecryptedTextProps) {
  const [displayText, setDisplayText] = useState(text);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const runScramble = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayText(text);
      return;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    let iteration = 0;
    const step = Math.max(0.45, text.length / 16);

    intervalRef.current = setInterval(() => {
      setDisplayText(
        text
          .split('')
          .map((char, idx) => {
            if (char === ' ') return ' ';
            if (idx < iteration) return text[idx];
            return CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)];
          })
          .join('')
      );

      iteration += step;
      if (iteration >= text.length) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setDisplayText(text);
      }
    }, speedMs);
  };

  useEffect(() => {
    if (animateOn === 'mount') {
      runScramble();
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <span
      className={className}
      onMouseEnter={animateOn === 'hover' ? runScramble : undefined}
    >
      {displayText}
    </span>
  );
}
