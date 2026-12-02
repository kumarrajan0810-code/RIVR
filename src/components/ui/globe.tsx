"use client";

import React, { useEffect, useRef } from "react";
import createGlobe from "cobe";
import { cn } from "@/lib/utils";

interface EarthProps {
  className?: string;
  theta?: number;
  dark?: number;
  scale?: number;
  diffuse?: number;
  mapSamples?: number;
  mapBrightness?: number;
  baseColor?: [number, number, number];
  markerColor?: [number, number, number];
  glowColor?: [number, number, number];
  phiOffset?: number;
  autoRotateSpeed?: number;
}

const DEFAULT_MARKERS: { location: [number, number]; size: number }[] = [
  { location: [34.0522, -118.2437], size: 0.06 }, // Los Angeles
  { location: [35.6762, 139.6503], size: 0.06 },  // Tokyo
  { location: [37.5665, 126.978], size: 0.05 },   // Seoul
  { location: [51.5072, -0.1276], size: 0.05 },   // London
  { location: [19.076, 72.8777], size: 0.05 },    // Mumbai
  { location: [48.8566, 2.3522], size: 0.045 },   // Paris
];

const DEFAULT_ARCS: { from: [number, number]; to: [number, number] }[] = [
  { from: [34.0522, -118.2437], to: [51.5072, -0.1276] },
  { from: [51.5072, -0.1276], to: [19.076, 72.8777] },
  { from: [19.076, 72.8777], to: [37.5665, 126.978] },
  { from: [37.5665, 126.978], to: [35.6762, 139.6503] },
];

export default function Earth({
  className,
  theta = 0.26,
  dark = 1,
  scale = 1.06,
  diffuse = 1.4,
  mapSamples = 18000,
  mapBrightness = 7,
  baseColor = [0.22, 0.19, 0.16],
  markerColor = [0.96, 0.84, 0.66],
  glowColor = [0.886, 0.718, 0.533],
  phiOffset = 0,
  autoRotateSpeed = 0.0035,
}: EarthProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phiOffsetRef = useRef(phiOffset);
  const smoothOffsetRef = useRef(phiOffset);

  useEffect(() => {
    phiOffsetRef.current = phiOffset;
  }, [phiOffset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let width = canvas.offsetWidth || 280;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const onResize = () => {
      if (canvasRef.current && canvasRef.current.offsetWidth > 0) {
        width = canvasRef.current.offsetWidth;
      }
    };
    window.addEventListener("resize", onResize, { passive: true });

    let basePhi = 0.4;
    let rafId = 0;

    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: width * dpr,
      height: width * dpr,
      phi: basePhi + smoothOffsetRef.current,
      theta,
      dark,
      scale,
      diffuse,
      mapSamples,
      mapBrightness,
      mapBaseBrightness: 0.08,
      baseColor,
      markerColor,
      glowColor,
      opacity: 0.96,
      markers: DEFAULT_MARKERS,
      arcs: DEFAULT_ARCS,
      arcColor: glowColor,
      arcWidth: 0.5,
      arcHeight: 0.25,
    });

    const animate = () => {
      basePhi += autoRotateSpeed;
      smoothOffsetRef.current +=
        (phiOffsetRef.current - smoothOffsetRef.current) * 0.08;

      globe.update({
        phi: basePhi + smoothOffsetRef.current,
        width: width * dpr,
        height: width * dpr,
      });

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      globe.destroy();
    };
  }, [
    theta,
    dark,
    scale,
    diffuse,
    mapSamples,
    mapBrightness,
    baseColor,
    markerColor,
    glowColor,
    autoRotateSpeed,
  ]);

  return (
    <div
      className={cn(
        "relative flex items-center justify-center aspect-square w-full max-w-[320px] select-none",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          contain: "layout paint size",
        }}
      />
    </div>
  );
}

