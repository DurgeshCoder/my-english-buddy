"use client";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Card with a soft light that follows the cursor (React Bits "SpotlightCard" style). */
export function SpotlightCard({ children, className, color = "color-mix(in oklch, var(--foreground) 5%, transparent)" }: { children: ReactNode; className?: string; color?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        ref.current!.style.setProperty("--x", `${e.clientX - r.left}px`);
        ref.current!.style.setProperty("--y", `${e.clientY - r.top}px`);
      }}
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-card p-5 text-card-foreground shadow-sm transition-shadow hover:shadow-md",
        className,
      )}
      style={{ ["--spot" as string]: color }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: "radial-gradient(320px circle at var(--x) var(--y), var(--spot), transparent 70%)" }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
