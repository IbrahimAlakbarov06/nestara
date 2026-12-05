import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm text-foreground placeholder:text-muted-2 outline-none transition focus:border-lavender/50 focus:bg-white/[0.06] focus:ring-4 focus:ring-lavender/10",
        className
      )}
      {...props}
    />
  );
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-foreground placeholder:text-muted-2 outline-none transition focus:border-lavender/50 focus:ring-4 focus:ring-lavender/10",
        className
      )}
      {...props}
    />
  );
}

export { Input, Textarea };
