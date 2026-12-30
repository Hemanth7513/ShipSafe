'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { LetterGrade } from '@/lib/types/scan';

interface SecurityCore3DProps {
  mode: 'idle' | 'scanning' | 'result';
  grade?: LetterGrade;
  className?: string;
}

const GRADE_HEX: Record<LetterGrade, number> = {
  A: 0x34d399,
  B: 0xe5e5e5,
  C: 0xfbbf24,
  D: 0xfb923c,
  F: 0xf87171,
};

/**
 * Interactive Three.js WebGL 3D security geometry that responds to pointer
 * parallax, active scanning state, and audit grade.
 */
export default function SecurityCore3D({
  mode,
  grade,
  className = '',
}: SecurityCore3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const gradeRef = useRef(grade);

  modeRef.current = mode;
  gradeRef.current = grade;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = 5.4;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Outer geodesic wireframe shell
    const outerGeo = new THREE.IcosahedronGeometry(1.65, 1);
    const outerWireGeo = new THREE.WireframeGeometry(outerGeo);
    const outerMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.18,
    });
    const outerWire = new THREE.LineSegments(outerWireGeo, outerMat);
    rootGroup.add(outerWire);

    // 2. Inner faceted shield octahedron
    const innerGeo = new THREE.OctahedronGeometry(0.86, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      emissive: 0x27272a,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    rootGroup.add(innerMesh);

    const innerEdgesGeo = new THREE.EdgesGeometry(innerGeo);
    const innerEdgesMat = new THREE.LineBasicMaterial({
      color: 0xe4e4e7,
      transparent: true,
      opacity: 0.5,
    });
    const innerEdges = new THREE.LineSegments(innerEdgesGeo, innerEdgesMat);
    innerMesh.add(innerEdges);

    // 3. Orbital telemetry rings
    const ringGeo1 = new THREE.TorusGeometry(2.05, 0.008, 12, 96);
    const ringMat1 = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 2.6;
    ring1.rotation.y = Math.PI / 6;
    rootGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.3, 0.006, 12, 96);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xa1a1aa,
      transparent: true,
      opacity: 0.14,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI / 3;
    ring2.rotation.z = Math.PI / 5;
    rootGroup.add(ring2);

    // 4. Orbital particle nodes
    const particleCount = 64;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 2.0 + (i % 3) * 0.25;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pointsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.045,
      transparent: true,
      opacity: 0.55,
    });
    const points = new THREE.Points(pointsGeo, pointsMat);
    rootGroup.add(points);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.PointLight(0xffffff, 18, 20);
    keyLight.position.set(3.5, 3.5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xa1a1aa, 12, 20);
    rimLight.position.set(-4, -3, 2);
    scene.add(rimLight);

    const targetColor = new THREE.Color(0xffffff);
    const currentColor = new THREE.Color(0xffffff);
    let targetMouseX = 0;
    let targetMouseY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetMouseX = nx * 0.32;
      targetMouseY = ny * 0.24;
    };

    if (!prefersReduced) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const applyAccentColor = () => {
      const m = modeRef.current;
      const g = gradeRef.current;
      if (m === 'scanning') {
        targetColor.setHex(0x34d399);
      } else if (m === 'result' && g) {
        targetColor.setHex(GRADE_HEX[g]);
      } else {
        targetColor.setHex(0xffffff);
      }
      currentColor.lerp(targetColor, 0.08);
      outerMat.color.copy(currentColor);
      innerEdgesMat.color.copy(currentColor);
      pointsMat.color.copy(currentColor);
      keyLight.color.copy(currentColor);
    };

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();
      const isScanning = modeRef.current === 'scanning';
      const speed = isScanning ? 2.4 : 0.55;

      applyAccentColor();

      if (!prefersReduced) {
        outerWire.rotation.y = elapsed * 0.18 * speed;
        outerWire.rotation.x = Math.sin(elapsed * 0.35) * 0.12;

        innerMesh.rotation.y = -elapsed * 0.32 * speed;
        innerMesh.rotation.z = Math.cos(elapsed * 0.4) * 0.16;

        ring1.rotation.z = elapsed * 0.25 * speed;
        ring2.rotation.y = -elapsed * 0.22 * speed;
        points.rotation.y = elapsed * 0.1 * speed;

        const scalePulse = isScanning ? 1 + Math.sin(elapsed * 4.5) * 0.035 : 1;
        rootGroup.scale.setScalar(scalePulse);

        rootGroup.rotation.y += (targetMouseX - rootGroup.rotation.y) * 0.06;
        rootGroup.rotation.x += (targetMouseY - rootGroup.rotation.x) * 0.06;
      }

      renderer?.render(scene, camera);

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      outerGeo.dispose();
      outerWireGeo.dispose();
      outerMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      innerEdgesGeo.dispose();
      innerEdgesMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      pointsGeo.dispose();
      pointsMat.dispose();
      renderer?.dispose();

      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
