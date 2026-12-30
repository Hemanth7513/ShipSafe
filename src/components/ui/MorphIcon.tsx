'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface MorphIconProps {
  iconKey: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Smooth scale/opacity icon morph transition between two icon states (e.g. Copy <-> Check).
 */
export default function MorphIcon({ iconKey, children, className = '' }: MorphIconProps) {
  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={iconKey}
          initial={{ opacity: 0, scale: 0.72, rotate: -12 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.72, rotate: 12 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center justify-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
