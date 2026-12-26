"use client";

import { motion, useReducedMotion } from "motion/react";
import { createPrng } from "@/lib/prng";
import { FLOW_COLORS } from "./RequestFlow";

const COLORS = [FLOW_COLORS.request, FLOW_COLORS.hit, FLOW_COLORS.miss];

/** One-shot celebration behind the score when an incident is resolved. */
export function ResultBurst({ seed }: { seed: number }) {
  if (useReducedMotion()) return null;
  const rand = createPrng(seed);
  return (
    <div aria-hidden className="pointer-events-none absolute left-16 top-16">
      {Array.from({ length: 36 }, (_, i) => {
        const angle = rand() * Math.PI * 2;
        const distance = 90 + rand() * 260;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance * 0.6;
        return (
          <motion.span
            key={i}
            className="absolute h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: COLORS[i % COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 1 }}
            animate={{ x, y: [0, y, y + 50], opacity: [0, 1, 0], scale: [1, 1.4, 0.4] }}
            transition={{ duration: 1.3 + rand() * 0.6, delay: 0.85, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}
