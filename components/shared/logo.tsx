import { cn } from "@/lib/utils";

/** Nestara mark — a nest of three arcs cradling a star. */
export function Logo({ className, withWord = true }: { className?: string; withWord?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 40 40" className="size-8" aria-hidden>
        <defs>
          <linearGradient id="nst-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ddd6fe" />
            <stop offset="0.55" stopColor="#a78bfa" />
            <stop offset="1" stopColor="#e879f9" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="#11163a" stroke="rgba(196,181,253,.25)" />
        <path d="M9 21c2.8 6.5 7 9.5 11 9.5S28.2 27.5 31 21" stroke="url(#nst-g)" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M12.5 19.5c2 4 4.8 6 7.5 6s5.5-2 7.5-6" stroke="url(#nst-g)" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".7" />
        <path d="M20 8.5l1.6 3.6 3.9.4-2.9 2.6.8 3.8L20 17l-3.4 1.9.8-3.8-2.9-2.6 3.9-.4z" fill="url(#nst-g)" />
      </svg>
      {withWord && <span className="text-[19px] font-extrabold tracking-[-0.03em]">Nestara</span>}
    </span>
  );
}
