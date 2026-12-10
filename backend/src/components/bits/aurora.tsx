"use client";
import { motion, useReducedMotion } from "motion/react";

/** Slow-moving colour blobs for the login background (React Bits "Aurora" style, CSS only). */
export function Aurora() {
  const reduce = useReducedMotion();
  const blobs = [
    { c: "oklch(0.7 0.18 280 / 0.55)", x: ["-10%", "15%", "-10%"], y: ["-10%", "10%", "-10%"], s: "60vmax", l: "-10%", t: "-20%" },
    { c: "oklch(0.78 0.14 200 / 0.45)", x: ["10%", "-15%", "10%"], y: ["5%", "-10%", "5%"], s: "50vmax", l: "45%", t: "-10%" },
    { c: "oklch(0.8 0.14 340 / 0.4)", x: ["0%", "10%", "0%"], y: ["10%", "-5%", "10%"], s: "45vmax", l: "15%", t: "45%" },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{ background: b.c, width: b.s, height: b.s, left: b.l, top: b.t }}
          animate={reduce ? undefined : { x: b.x, y: b.y }}
          transition={{ duration: 18 + i * 4, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
