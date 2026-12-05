import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.97] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-lavender text-ink hover:bg-lavender-2 shadow-[0_10px_40px_-10px_rgba(167,139,250,0.7)]",
        glow: "btn-glow bg-[#0d1130] text-foreground hover:bg-[#141a45]",
        secondary: "bg-white/[0.06] text-foreground border border-white/10 hover:bg-white/[0.1] hover:border-white/20",
        ghost: "text-muted hover:text-foreground hover:bg-white/[0.06]",
        outline: "border border-border-strong text-foreground hover:bg-white/[0.05] hover:border-lavender/50",
        success: "bg-mint/15 text-mint border border-mint/30",
        link: "text-lavender underline-offset-4 hover:underline rounded-none",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-4 text-[13px]",
        lg: "h-13 px-7 text-[15px]",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
