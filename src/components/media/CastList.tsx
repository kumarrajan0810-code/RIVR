"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { CastMember } from "@/providers/core/types";
import { User, ArrowUpRight } from "lucide-react";

interface CastListProps {
  cast?: CastMember[];
}

function getCastHref(member: CastMember): string {
  // Anime entries represent characters rather than real-world actors on TMDB.
  if (member.id.startsWith("char-")) {
    return `/search?q=${encodeURIComponent(member.name)}`;
  }

  const routeId = /^\d+$/.test(member.id)
    ? `star-${member.id}`
    : encodeURIComponent(member.id);

  return `/stars/${routeId}?name=${encodeURIComponent(member.name)}`;
}

export function CastList({ cast }: CastListProps) {
  if (!cast || cast.length === 0) return null;

  const roster = cast.slice(0, 14);

  return (
    <div className="space-y-6">
      <h2 className="font-editorial text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#F4F4F5]">
        Top Cast
      </h2>

      {/* Slanted Vertical Portrait Slice Roster (FCB Players / R6 Operator inspired) */}
      <div className="flex items-stretch gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-4 px-2">
        {roster.map((member, index) => {
          const isCharacter = member.id.startsWith("char-");
          const indexLabel = String(index + 1).padStart(2, "0");

          return (
            <Link
              key={`${member.id}-${index}`}
              href={getCastHref(member)}
              className="group relative shrink-0 w-[148px] sm:w-[168px] h-[300px] sm:h-[340px] -skew-x-[7deg] origin-center overflow-hidden bg-[#121218] border border-white/12 hover:border-[#E2B788]/70 shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:shadow-[0_22px_48px_rgba(0,0,0,0.9),0_0_24px_rgba(226, 183, 136,0.22)] transition-all duration-300 hover:-translate-y-2 hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B788]"
              style={{
                clipPath:
                  "polygon(0 0, 100% 0, 100% 91%, 50% 100%, 0 91%)",
              }}
            >
              {/* Counter-skewed Portrait Layer */}
              <div className="absolute inset-0 skew-x-[7deg] scale-[1.16] origin-center bg-[#15151E]">
                {member.profileImage ? (
                  <Image
                    src={member.profileImage}
                    alt={member.name}
                    fill
                    className="object-cover object-top grayscale-[60%] brightness-90 contrast-105 group-hover:grayscale-0 group-hover:brightness-105 group-hover:scale-105 transition-all duration-500"
                    sizes="190px"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#1A1A24] to-[#0B0B10] text-zinc-600">
                    <User className="w-14 h-14 opacity-60 group-hover:text-[#E2B788] transition-colors" />
                  </div>
                )}
              </div>

              {/* Subtle top specular accent */}
              <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-[#E2B788]/0 group-hover:via-[#E2B788] to-transparent transition-all duration-300" />

              {/* Dark diagonal vignette fading into angled chevron nameplate */}
              <div className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#07070A] via-[#07070A]/88 to-transparent pointer-events-none" />

              {/* Angled Nameplate & Emblem Footer */}
              <div className="absolute inset-x-0 bottom-0 p-3.5 pb-6 flex flex-col items-center text-center skew-x-[7deg]">
                {/* Index Emblem Pill */}
                <div className="mb-2 px-2 py-0.5 rounded bg-[#0C0C12]/90 border border-white/15 group-hover:border-[#E2B788]/70 text-[10px] font-mono font-bold tracking-widest text-zinc-300 group-hover:text-[#E2B788] transition-colors flex items-center gap-1">
                  <span>#{indexLabel}</span>
                  <ArrowUpRight className="w-2.5 h-2.5 opacity-0 -ml-1 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                </div>

                <div className="text-[13px] sm:text-sm font-editorial font-black uppercase tracking-wide text-[#F4F4F5] group-hover:text-[#E2B788] transition-colors line-clamp-1">
                  {member.name}
                </div>

                {member.character && (
                  <div className="text-[11px] text-zinc-400 group-hover:text-zinc-200 transition-colors line-clamp-1 mt-0.5 max-w-[92%]">
                    {member.character}
                  </div>
                )}

                <span className="mt-1.5 text-[9px] font-mono uppercase tracking-[0.2em] text-[#E2B788]/0 group-hover:text-[#E2B788]/90 transition-all">
                  {isCharacter ? "Search Anime" : "Filmography"}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
