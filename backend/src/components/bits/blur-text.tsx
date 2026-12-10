"use client";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** Words fade in from a blur, one after another (React Bits "BlurText" style). */
export function BlurText({ text, className, delay = 0.04 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span className={cn("inline-flex flex-wrap", className)}>
      {text.split(" ").map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          initial={{ filter: "blur(8px)", opacity: 0, y: 6 }}
          animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: i * delay, ease: "easeOut" }}
          className="mr-[0.25em] inline-block"
        >
          {w}
        </motion.span>
      ))}
    </span>
  );
}
