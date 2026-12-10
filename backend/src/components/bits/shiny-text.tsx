import { cn } from "@/lib/utils";

/** Text with a light sweep across it (React Bits "ShinyText" style). */
export function ShinyText({ text, className }: { text: string; className?: string }) {
  return (
    <span
      className={cn("animate-shine bg-clip-text text-transparent motion-reduce:animate-none", className)}
      style={{
        backgroundImage: "linear-gradient(110deg, var(--color-primary) 35%, oklch(0.85 0.1 290) 50%, var(--color-primary) 65%)",
        backgroundSize: "200% 100%",
      }}
    >
      {text}
    </span>
  );
}
