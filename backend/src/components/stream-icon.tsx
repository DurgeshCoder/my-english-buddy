import {
  BookOpen, Briefcase, Building2, Calculator, Code, Cog, Cpu, Dna, FlaskConical, Globe, Leaf, Palette, Plane, Scale, Stethoscope, Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const STREAM_ICON_COMPONENTS: Record<string, LucideIcon> = {
  cpu: Cpu, cog: Cog, zap: Zap, dna: Dna, building: Building2, briefcase: Briefcase, book: BookOpen, flask: FlaskConical,
  code: Code, globe: Globe, leaf: Leaf, stethoscope: Stethoscope, scale: Scale, palette: Palette, calculator: Calculator, plane: Plane,
};

/** Coloured rounded tile with the stream's icon. */
export function StreamIcon({ icon, color, className }: { icon: string; color: string; className?: string }) {
  const Icon = STREAM_ICON_COMPONENTS[icon] ?? BookOpen;
  return (
    <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-xl", className)} style={{ background: `${color}22`, color }}>
      <Icon className="size-5" />
    </span>
  );
}
