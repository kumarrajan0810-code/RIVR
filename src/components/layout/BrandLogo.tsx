"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandIconProps {
  size?: number;
  className?: string;
}

export function BrandIcon({ size = 32, className }: BrandIconProps) {
  return (
    <div
      className={cn(
        "relative rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center",
        className
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src="/brand/logo-r.png"
        alt="RIVR Logo"
        width={size}
        height={size}
        className="object-contain w-full h-full"
        priority
      />
    </div>
  );
}

interface BrandWordmarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  height?: number;
}

export function BrandWordmark({ className, size = "md", height }: BrandWordmarkProps) {
  const defaultHeights = {
    sm: 28,
    md: 36,
    lg: 44,
  };

  const finalHeight = height ?? defaultHeights[size] ?? 36;
  const finalWidth = Math.round(finalHeight * 0.77);

  return (
    <div
      className={cn(
        "relative flex-shrink-0 flex items-center justify-start select-none",
        className
      )}
      style={{ height: finalHeight, width: finalWidth }}
    >
      <Image
        src="/brand/logo-r.png"
        alt="Revara"
        width={finalWidth}
        height={finalHeight}
        className="object-contain object-left h-full w-auto drop-shadow-[0_2px_10px_rgba(226,183,136,0.22)]"
        priority
      />
    </div>
  );
}
