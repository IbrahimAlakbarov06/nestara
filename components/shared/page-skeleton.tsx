import { cn } from "@/lib/utils";

/** Server-rendered placeholders for loading.tsx: instant feedback on navigation, no layout jump. */
const Bar = ({ className }: { className?: string }) => (
  <div className={cn("rounded-full bg-white/[0.06] motion-safe:animate-pulse", className)} />
);
const Block = ({ className }: { className?: string }) => (
  <div className={cn("card rounded-[28px] bg-white/[0.02] motion-safe:animate-pulse", className)} />
);

function Header() {
  return (
    <div className="space-y-4">
      <Bar className="h-3 w-40" />
      <Bar className="h-12 w-[min(36rem,90%)] md:h-16" />
      <Bar className="h-4 w-[min(28rem,80%)]" />
    </div>
  );
}

export function PageSkeleton({ variant }: { variant: "grid" | "feed" | "chat" | "detail" | "form" }) {
  if (variant === "chat")
    return (
      <section aria-busy className="mx-auto max-w-7xl px-3 pb-10 pt-24 md:px-8 md:pt-28" role="status">
        <span className="sr-only">Loading…</span>
        <div className="glass grid h-[calc(100svh-130px)] min-h-[520px] grid-cols-1 gap-4 overflow-hidden rounded-[30px] p-5 lg:grid-cols-[300px_1fr]">
          <div className="space-y-3">
            <Bar className="h-8 w-40" />
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="size-12 shrink-0 rounded-full bg-white/[0.06] motion-safe:animate-pulse" />
                <Bar className="h-4 flex-1" />
              </div>
            ))}
          </div>
          <Block className="hidden lg:block" />
        </div>
      </section>
    );
  return (
    <section aria-busy role="status" className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <span className="sr-only">Loading…</span>
      <Header />
      {variant === "grid" && (
        <>
          <Block className="mt-10 h-28" />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Block key={i} className="h-80" />
            ))}
          </div>
        </>
      )}
      {variant === "feed" && (
        <div className="mt-10 grid gap-6 lg:grid-cols-[260px_1fr_300px]">
          <Block className="hidden h-96 lg:block" />
          <div className="space-y-5">
            <Block className="h-16" />
            {Array.from({ length: 3 }, (_, i) => (
              <Block key={i} className="h-48" />
            ))}
          </div>
          <Block className="hidden h-72 lg:block" />
        </div>
      )}
      {variant === "detail" && (
        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <Block className="h-72" />
            <Block className="h-56" />
          </div>
          <Block className="h-80" />
        </div>
      )}
      {variant === "form" && (
        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <Block className="h-44" />
            <Block className="h-[32rem]" />
          </div>
          <div className="space-y-6">
            <Block className="h-40" />
            <Block className="h-56" />
          </div>
        </div>
      )}
    </section>
  );
}
