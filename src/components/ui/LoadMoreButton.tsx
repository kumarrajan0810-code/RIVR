"use client";

import { Loader2 } from "lucide-react";

interface LoadMoreButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}

/** Shared chamfered Load More CTA matching the Streaming Network detail page. */
export function LoadMoreButton({
  onClick,
  loading = false,
  label = "Load More",
}: LoadMoreButtonProps) {
  return (
    <div className="flex justify-center pt-4">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="inline-flex items-center gap-2.5 px-7 py-3 bg-[#F4F4F5] hover:bg-white disabled:opacity-60 text-[#08080B] font-bold text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_26px_rgba(244,244,245,0.22)] transition-all active:scale-[0.98] chamfer-cta cursor-pointer"
      >
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>{loading ? "Loading..." : label}</span>
      </button>
    </div>
  );
}
