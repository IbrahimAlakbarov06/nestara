import { cn } from "@/lib/utils";
import { tight } from "@/components/shared/tight";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
  className,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden pt-36 pb-10 md:pt-44 md:pb-14", className)}>
      {/* ambient glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[560px] w-[960px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.26),transparent)]" />
        <div className="bg-grid mask-fade-b absolute inset-0 opacity-60" />
      </div>
      <div className="relative mx-auto max-w-7xl px-5 md:px-8">
        {/* CSS entrances: visible from the first paint (the h1 is the LCP element), no hydration needed. */}
        <p className="eyebrow enter-fade">✦ {eyebrow}</p>
        <h1 style={{ animationDelay: "0.05s" }} className="enter-rise display mt-5 max-w-4xl text-[clamp(2.4rem,6vw,5rem)]">
          {tight(title)}
        </h1>
        {subtitle && (
          <p style={{ animationDelay: "0.12s" }} className="enter-rise mt-5 max-w-2xl text-base text-muted md:text-lg">
            {subtitle}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
