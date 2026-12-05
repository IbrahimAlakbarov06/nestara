"use client";

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export function Chip({
  active,
  onClick,
  children,
  className,
}: {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition-all duration-200 cursor-pointer",
        active
          ? "border-lavender/60 bg-lavender/15 text-lavender-2 shadow-[0_0_20px_-6px_rgba(167,139,250,0.6)]"
          : "border-white/10 bg-white/[0.03] text-muted hover:border-white/25 hover:text-foreground",
        className
      )}
    >
      {active && <Check className="size-3" />}
      {children}
    </button>
  );
}
