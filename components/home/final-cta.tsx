"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/shared/smart-image";
import { EASE } from "@/components/shared/reveal";
import { useI18n } from "@/lib/i18n";
import { PORTRAITS } from "@/lib/images";
import { tight } from "@/components/shared/tight";

export function FinalCta() {
  const { t } = useI18n();
  const faces = Object.entries(PORTRAITS).slice(0, 7);
  return (
    <section className="relative px-3 pb-24 md:px-6 md:pb-32">
      <motion.div
        initial={{ opacity: 0, y: 60, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 1.2, ease: EASE }}
        className="grain relative mx-auto max-w-7xl overflow-hidden rounded-[36px] border border-white/10 bg-[#0a0d2c] px-6 py-24 text-center md:py-32"
      >
        <div aria-hidden className="absolute inset-0">
          <div className="absolute left-1/2 top-full size-[900px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-[conic-gradient(from_180deg,#6366f1,#a78bfa,#e879f9,#8b5cf6,#6366f1)] opacity-50 blur-[120px] animate-spin-slow [animation-duration:20s]" />
          <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(60%_60%_at_50%_40%,#000,transparent)]" />
        </div>

        <div className="relative">
          <div className="mx-auto flex w-fit -space-x-3">
            {faces.map(([name, id], i) => (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 20, scale: 0.6 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.07, type: "spring", stiffness: 260, damping: 18 }}
              >
                <Avatar id={id} name={name} className="size-12 ring-4 ring-[#0a0d2c]" />
              </motion.div>
            ))}
          </div>
          <h2 className="display mx-auto mt-10 max-w-4xl text-[clamp(2.6rem,7vw,6rem)]">
            {tight(t.cta.title1)}
            <br />
            <span className="text-gradient">{tight(t.cta.title2)}</span>
          </h2>
          <Button asChild size="lg" className="group mt-10">
            <Link href="/explore">
              {t.cta.button} <ArrowRight className="transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>
      </motion.div>
    </section>
  );
}
