import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card as UiCard, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge as UiBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { inputClass } from "@/components/ui/input";
import { Table as UiTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BlurText } from "@/components/bits/blur-text";
import { CountUp } from "@/components/bits/count-up";
import { SpotlightCard } from "@/components/bits/spotlight-card";
import { FadeIn } from "@/components/bits/fade-in";

/** Page title (blur-in) with optional subtitle and actions. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight"><BlurText text={title} /></h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

/** Section card with an optional title and right-side slot; fades in. */
export function Card({ title, children, className = "", right, index = 0 }: { title?: string; children: ReactNode; className?: string; right?: ReactNode; index?: number }) {
  return (
    <FadeIn index={index} className={className}>
      <UiCard className="h-full">
        {(title || right) && (
          <CardHeader>
            {title && <CardTitle>{title}</CardTitle>}
            {right}
          </CardHeader>
        )}
        <CardContent>{children}</CardContent>
      </UiCard>
    </FadeIn>
  );
}

/** KPI tile: numbers count up; the card has a cursor spotlight. */
export function Stat({ label, value, hint, tone = "default", icon, decimals = 0, suffix = "", index = 0 }: {
  label: string; value: ReactNode | number; hint?: string; tone?: "default" | "good" | "warn"; icon?: ReactNode; decimals?: number; suffix?: string; index?: number;
}) {
  const toneCls = tone === "good" ? "text-emerald-600 dark:text-emerald-400" : tone === "warn" ? "text-amber-600" : "text-foreground";
  return (
    <FadeIn index={index} className="h-full">
      <SpotlightCard className="h-full">
        <div className="flex items-center justify-between">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
          {icon && <div className="rounded-lg bg-primary/10 p-1.5 text-primary [&_svg]:size-4">{icon}</div>}
        </div>
        <div className={cn("mt-2 text-3xl font-semibold tabular-nums", toneCls)}>
          {typeof value === "number" ? <CountUp to={value} decimals={decimals} suffix={suffix} /> : value}
        </div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </SpotlightCard>
    </FadeIn>
  );
}

export function Table({ head, rows, empty = "Nothing here yet." }: { head: ReactNode[]; rows: ReactNode[][]; empty?: string }) {
  return (
    <UiTable>
      <TableHeader>
        <TableRow className="hover:bg-transparent">{head.map((h, i) => <TableHead key={i}>{h}</TableHead>)}</TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={head.length} className="py-10 text-center text-muted-foreground">{empty}</TableCell>
          </TableRow>
        )}
        {rows.map((r, i) => (
          <TableRow key={i}>{r.map((c, j) => <TableCell key={j}>{c}</TableCell>)}</TableRow>
        ))}
      </TableBody>
    </UiTable>
  );
}

const TONES = { slate: "secondary", green: "success", amber: "warning", red: "danger", indigo: "info" } as const;
export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <UiBadge variant={TONES[tone]}>{children}</UiBadge>;
}

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  return <Link href={href} className={buttonVariants({ variant: variant === "primary" ? "default" : "outline" })}>{children}</Link>;
}

export const btn = buttonVariants({ variant: "default" });
export const btnSecondary = buttonVariants({ variant: "outline" });
export const btnDanger = cn(buttonVariants({ variant: "outline" }), "border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive");
export const input = inputClass;
export const label = "mb-1.5 block text-xs font-medium text-muted-foreground";

export function pct(v: number | null | undefined, digits = 1) {
  return v === null || v === undefined || Number.isNaN(v) ? "—" : `${Number(v).toFixed(digits)}%`;
}
export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(d));
}
export function fmtDateTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(d));
}
