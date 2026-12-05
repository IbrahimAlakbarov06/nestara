import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-lavender/12 text-lavender-2 border border-lavender/20",
        muted: "bg-white/[0.05] text-muted border border-white/[0.08]",
        mint: "bg-mint/10 text-mint border border-mint/25",
        amber: "bg-amber/10 text-amber border border-amber/25",
        solid: "bg-lavender text-ink",
        ink: "bg-ink/5 text-ink/70 border border-ink/10",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
