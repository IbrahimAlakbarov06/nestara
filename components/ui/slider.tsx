"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

/** The accessible name (`aria-label`) goes on the thumb, which is the element with role="slider". */
function Slider({ className, value, defaultValue, "aria-label": label, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const thumbs = (value ?? defaultValue ?? [0]).length;
  return (
    <SliderPrimitive.Root
      value={value}
      defaultValue={defaultValue}
      className={cn("relative flex w-full touch-none select-none items-center py-2", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-white/10">
        <SliderPrimitive.Range className="absolute h-full bg-gradient-to-r from-indigo via-violet to-orchid" />
      </SliderPrimitive.Track>
      {Array.from({ length: thumbs }).map((_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          aria-label={label}
          className="block size-5 cursor-grab rounded-full border-2 border-lavender bg-ink shadow-[0_0_0_6px_rgba(167,139,250,0.15)] transition focus-visible:outline-none focus-visible:shadow-[0_0_0_8px_rgba(167,139,250,0.3)] active:cursor-grabbing"
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
