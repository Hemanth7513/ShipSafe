'use client';

import React from 'react';
import TiltCard from './ui/TiltCard';

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  borderBeamColor?: string;
  borderBeamDurationSec?: number;
  tilt?: boolean;
  maxTiltDeg?: number;
}

/**
 * Frosted obsidian container with cursor-tracking spotlight, optional border beam,
 * and subtle 3D perspective tilt.
 */
export default function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(255, 255, 255, 0.07)',
  borderBeamColor,
  borderBeamDurationSec = 8,
  tilt = true,
  maxTiltDeg = 3.2,
}: SpotlightCardProps) {
  return (
    <TiltCard
      className={className}
      spotlightColor={spotlightColor}
      borderBeamColor={borderBeamColor}
      borderBeamDurationSec={borderBeamDurationSec}
      maxTiltDeg={maxTiltDeg}
      disableTilt={!tilt}
    >
      {children}
    </TiltCard>
  );
}
