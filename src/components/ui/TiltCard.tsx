'use client';

import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';
import BorderBeam from './BorderBeam';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  borderBeamColor?: string;
  borderBeamDurationSec?: number;
  maxTiltDeg?: number;
  disableTilt?: boolean;
}

/**
 * ForgeUI / Uilora-style 3D perspective tilt surface with a cursor-tracked
 * radial spotlight. Uses inline perspective transform on the card itself so
 * CSS Grid / Flex classes (e.g. lg:col-span-7) apply directly without wrapper divs.
 */
export default function TiltCard({
  children,
  className = '',
  spotlightColor = 'rgba(255, 255, 255, 0.075)',
  borderBeamColor,
  borderBeamDurationSec = 8,
  maxTiltDeg = 3.5,
  disableTilt = false,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [spotPos, setSpotPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);
  const [tiltEnabled, setTiltEnabled] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 260, damping: 24, mass: 0.5 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTiltDeg, -maxTiltDeg]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTiltDeg, maxTiltDeg]);
  const tiltTransform = useMotionTemplate`perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

  useEffect(() => {
    if (typeof window === 'undefined' || disableTilt) {
      setTiltEnabled(false);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    setTiltEnabled(!reduced && finePointer);
  }, [disableTilt]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    setSpotPos({ x: relX, y: relY });

    if (tiltEnabled && rect.width > 0 && rect.height > 0) {
      mouseX.set(relX / rect.width - 0.5);
      mouseY.set(relY / rect.height - 0.5);
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={
        tiltEnabled
          ? {
              transform: tiltTransform,
              transformStyle: 'preserve-3d',
              willChange: 'transform',
            }
          : undefined
      }
      className={`relative overflow-hidden ${className}`}
    >
      {borderBeamColor && (
        <BorderBeam color={borderBeamColor} durationSec={borderBeamDurationSec} />
      )}
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300 z-0"
        style={{
          opacity: hovered ? 1 : 0,
          background: `radial-gradient(520px circle at ${spotPos.x}px ${spotPos.y}px, ${spotlightColor}, transparent 75%)`,
        }}
        aria-hidden="true"
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
