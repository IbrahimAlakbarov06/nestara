"use client";

import Link from "next/link";
import { m as motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/shared/smart-image";
import { EASE } from "@/components/shared/reveal";
import { useI18n } from "@/lib/i18n";
import type { Student } from "@/lib/types";
import { tight } from "@/components/shared/tight";

/** `faces`: newest real students with a photo. Without any, the avatar stack is left out. */
export function FinalCta({ faces }: { faces: Pick<Student, "id" | "name" | "photo">[] }) {
  const { t } = useI18n();
  return (
    <section className="cv-auto relative px-3 pb-24 md:px-6 md:pb-32">
      <motion.div
        initial={{ opacity: 0, y: 60, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 1.2, ease: EASE }}
        className="grain relative mx-auto max-w-7xl overflow-hidden rounded-[36px] border border-white/10 bg-[#0a0d2c] px-6 py-24 text-center md:py-32"
      >
        <div aria-hidden className="absolute inset-0">
          {/* Desktop: a slowly spinning blurred conic glow. Touch devices: the same colours as a static gradient (no 120px blur to repaint). */}
          <div className="rich-only absolute left-1/2 top-full size-[900px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-[conic-gradient(from_180deg,#6366f1,#a78bfa,#e879f9,#8b5cf6,#6366f1)] opacity-50 blur-[120px] animate-spin-slow [animation-duration:20s]" />
          <div className="touch-only absolute inset-x-0 bottom-0 h-3/4 bg-[radial-gradient(60%_70%_at_50%_100%,rgba(167,139,250,0.45),rgba(232,121,249,0.18)_45%,transparent_75%)]" />
          <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(60%_60%_at_50%_40%,#000,transparent)]" />
        </div>

        <div className="relative">
          {faces.length > 0 && (
          <div className="mx-auto mb-10 flex w-fit -space-x-3">
            {faces.map((f, i) => (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 20, scale: 0.6 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.07, type: "spring", stiffness: 260, damping: 18 }}
              >
                <Avatar id={f.photo} name={f.name} className="size-12 ring-4 ring-[#0a0d2c]" />
              </motion.div>
            ))}
          </div>
          )}
          <h2 className="display mx-auto max-w-4xl text-[clamp(2.6rem,7vw,6rem)]">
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
