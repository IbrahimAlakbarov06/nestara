"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Clock, MessageCircle, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useNestara } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Demo connection flow: Connect → Requested → (auto-accepted) → Message */
export function ConnectButton({ studentId, size = "sm", className }: { studentId: string; size?: "sm" | "default" | "lg"; className?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const state = useNestara((s) => s.connections[studentId]);
  const connect = useNestara((s) => s.connect);
  const openConversation = useNestara((s) => s.openConversation);

  const label = state === "connected" ? t.common.message : state === "pending" ? t.common.pending : t.common.connect;
  const Icon = state === "connected" ? MessageCircle : state === "pending" ? Clock : UserPlus;

  return (
    <Button
      size={size}
      variant={state === "pending" ? "secondary" : state === "connected" ? "outline" : "default"}
      disabled={state === "pending"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (state === "connected") {
          openConversation(studentId);
          router.push("/messages");
        } else connect(studentId);
      }}
      className={cn("relative overflow-hidden", className)}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={label}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -14, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="inline-flex items-center gap-2"
        >
          <Icon className={cn(state === "pending" && "animate-pulse")} /> {label}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
