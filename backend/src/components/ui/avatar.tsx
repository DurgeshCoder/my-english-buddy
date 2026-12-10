import { cn } from "@/lib/utils";

/** Initials avatar with a colour picked from the text. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";
  const hue = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white", className)}
      style={{ background: `linear-gradient(135deg, oklch(0.62 0.17 ${hue}), oklch(0.52 0.2 ${(hue + 40) % 360}))` }}
    >
      {initials}
    </span>
  );
}
