'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface BorderBeamProps {
  color?: string;
  durationSec?: number;
  className?: string;
}

/**
 * Uilora / MagicUI-style rotating hairline border beam rendered inside a 1px
 * masked ring so it never obscures card content and respects MotionConfig reducedMotion.
 */
export default function BorderBeam({
  color = 'rgba(255, 255, 255, 0.55)',
  durationSec = 7,
  className = '',
}: BorderBeamProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 rounded-[inherit] p-[1px] overflow-hidden ${className}`}
      style={{
        WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
      }}
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          repeat: Infinity,
          ease: 'linear',
          duration: durationSec,
        }}
        className="absolute left-1/2 top-1/2 h-[220%] w-[220%] -translate-x-1/2 -translate-y-1/2"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, transparent 285deg, ${color} 325deg, transparent 360deg)`,
        }}
      />
    </div>
  );
}
