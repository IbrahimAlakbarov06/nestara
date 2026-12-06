"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Clock, Loader2, MessageCircle, Pencil, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/components/auth/auth-prompt";
import { useServerAction } from "@/components/auth/use-action";
import { openConversation } from "@/lib/actions/social";
import { respondToRequest, sendConnectionRequest, syncConnections } from "@/lib/actions/connections";
import { fmt, useI18n } from "@/lib/i18n";
import { useNestara, useViewer } from "@/lib/store";
import type { Student } from "@/lib/types";
import { cn } from "@/lib/utils";

/** How long before we check whether a demo student has accepted (server accepts after ~3s). */
const DEMO_CHECK_MS = 3400;

/** Connect → Requested → (accepted) → Message. Incoming requests can be accepted inline. */
export function ConnectButton({
  student,
  size = "sm",
  className,
}: {
  student: Pick<Student, "id" | "name">;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const viewer = useViewer();
  const requireAuth = useRequireAuth();
  const call = useServerAction();
  const state = useNestara((s) => s.connections[student.id]);
  const setConnection = useNestara((s) => s.setConnection);
  const setConnections = useNestara((s) => s.setConnections);
  const [busy, setBusy] = useState(false);
  const first = student.name.split(" ")[0]!;

  if (viewer?.profileId === student.id) {
    return (
      <Button asChild size={size} variant="secondary" className={className}>
        <Link href="/account">
          <Pencil /> {t.account.title}
        </Link>
      </Button>
    );
  }

  const connect = async () => {
    if (!requireAuth({ kind: "connect", name: student.name })) return;
    setConnection(student.id, "pending"); // optimistic
    const r = await call(sendConnectionRequest(student.id), { kind: "connect", name: student.name });
    if (!r) return setConnection(student.id, null);
    setConnection(student.id, r.state);
    if (r.state === "connected") return void toast.success(fmt(t.account.accepted, { name: first }));
    toast.success(fmt(t.toast.requestSent, { name: first }), { description: t.toast.requestSentDesc });
    if (r.demo) {
      setTimeout(async () => {
        const map = await syncConnections();
        if (map.ok) {
          setConnections(map.data);
          if (map.data[student.id] === "connected") toast(fmt(t.toast.accepted, { name: first }), { description: t.toast.acceptedDesc });
        }
      }, DEMO_CHECK_MS);
    }
  };

  const accept = async () => {
    setConnection(student.id, "connected");
    const r = await call(respondToRequest(student.id, true));
    if (!r) return setConnection(student.id, "incoming");
    toast.success(fmt(t.account.accepted, { name: first }));
  };

  const message = async () => {
    if (!requireAuth({ kind: "message", name: student.name })) return;
    setBusy(true);
    const r = await call(openConversation(student.id), { kind: "message", name: student.name });
    setBusy(false);
    if (r) router.push(`/messages?c=${r.id}`);
  };

  const label =
    state === "connected" ? t.common.message : state === "pending" ? t.common.pending : state === "incoming" ? t.account.accept : t.common.connect;
  const Icon = busy ? Loader2 : state === "connected" ? MessageCircle : state === "pending" ? Clock : state === "incoming" ? Check : UserPlus;

  return (
    <Button
      size={size}
      variant={state === "pending" ? "secondary" : state === "connected" ? "outline" : "default"}
      disabled={state === "pending" || busy}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (state === "connected") message();
        else if (state === "incoming") accept();
        else connect();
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
          <Icon className={cn(state === "pending" && "animate-pulse", busy && "animate-spin")} /> {label}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
