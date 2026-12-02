"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "gold" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 rounded-lg cursor-pointer select-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B788] focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        // Variants
        variant === "primary" &&
          "bg-[#F4F4F5] text-[#08080B] font-bold uppercase tracking-wider hover:bg-white active:scale-[0.98] shadow-[0_0_26px_rgba(244,244,245,0.22)] rounded-none chamfer-cta",
        variant === "gold" &&
          "bg-[#E2B788] text-[#08080B] font-bold hover:bg-[#D4A472] active:scale-[0.98] shadow-lg shadow-[#E2B788]/15",
        variant === "secondary" &&
          "bg-[#15151C]/90 text-[#F4F4F5] hover:bg-[#1E1E28] border border-white/10 backdrop-blur-md",
        variant === "ghost" &&
          "text-muted-foreground hover:text-foreground hover:bg-white/5",
        variant === "danger" &&
          "bg-danger text-white hover:bg-danger/90 active:scale-[0.98]",
        variant === "outline" &&
          "border border-white/15 text-foreground hover:bg-white/5 hover:border-[#E2B788]/50",
        // Sizes
        size === "sm" && "text-sm px-3 py-1.5 rounded-md",
        size === "md" && "text-sm px-4 py-2.5",
        size === "lg" && "text-base px-6 py-3",
        size === "icon" && "p-2.5 rounded-lg",
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && (
        <svg
          className="animate-spin h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
