'use client';

import React, { useEffect, useState } from 'react';
import { useMotionValue, useSpring } from 'framer-motion';

interface NumberTickerProps {
  value: number;
  suffix?: string;
  className?: string;
}

/**
 * Spring-interpolated numeric ticker powered by Framer Motion.
 */
export default function NumberTicker({
  value,
  suffix = '',
  className = '',
}: NumberTickerProps) {
  const [display, setDisplay] = useState(value);
  const motionVal = useMotionValue(0);
  const springVal = useSpring(motionVal, { stiffness: 120, damping: 20, mass: 0.8 });

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(value);
      return;
    }

    motionVal.set(0);
    const frame = requestAnimationFrame(() => {
      motionVal.set(value);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, motionVal]);

  useEffect(() => {
    const unsubscribe = springVal.on('change', (latest) => {
      setDisplay(Math.round(latest));
    });
    return () => unsubscribe();
  }, [springVal]);

  return (
    <span className={className}>
      {display}
      {suffix}
    </span>
  );
}
