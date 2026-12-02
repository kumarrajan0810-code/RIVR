"use client";

import { usePathname } from "next/navigation";
import { TopNav } from "@/components/layout/TopNav";
import { MobileNav } from "@/components/layout/MobileNav";

const DETAIL_ROUTE_PATTERN = /^\/(movies|tv|anime|stars|networks)\/.+/;

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isDetailPage = DETAIL_ROUTE_PATTERN.test(pathname);

  return (
    <div className="min-h-screen bg-[#08080B] text-foreground flex flex-col">
      {!isDetailPage && <TopNav />}
      <main className={isDetailPage ? "flex-1 min-w-0 pb-12" : "flex-1 min-w-0 pb-20 lg:pb-12"}>
        {children}
      </main>
      {!isDetailPage && <MobileNav />}
    </div>
  );
}
