"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

/** Rolls smoothly to each new value. Pass `from` to count up on first render. */
export function AnimatedNumber({
  value,
  from = value,
  decimals = 0,
  duration = 0.6,
}: {
  value: number;
  from?: number;
  decimals?: number;
  duration?: number;
}) {
  const current = useMotionValue(from);
  const text = useTransform(current, (v) => v.toFixed(decimals));
  const reduced = useReducedMotion();

  useEffect(() => {
    const controls = animate(current, value, { duration: reduced ? 0 : duration, ease: "easeOut" });
    return () => controls.stop();
  }, [current, value, duration, reduced]);

  return <motion.span>{text}</motion.span>;
}
