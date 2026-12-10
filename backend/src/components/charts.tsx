"use client";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ReferenceLine,
} from "recharts";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const GRID = "var(--border)";
const TICK = { fontSize: 11, fill: "var(--muted-foreground)" };
const TIP = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }, cursor: { fill: "var(--accent)", opacity: 0.4 } };

export function TrendChart({ data, series, height = 260 }: { data: Record<string, string | number>[]; series: { key: string; name: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
        <XAxis dataKey="day" tick={TICK} />
        <YAxis allowDecimals={false} tick={TICK} />
        <Tooltip {...TIP} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={COLORS[i % COLORS.length]} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function GroupedBars({ data, xKey, series, height = 280, unit = "", maxY }: {
  data: Record<string, string | number | null>[]; xKey: string; series: { key: string; name: string }[]; height?: number; unit?: string; maxY?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} tick={TICK} />
        <YAxis tick={TICK} unit={unit} domain={maxY ? [0, maxY] : undefined} />
        <Tooltip {...TIP} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ScoreVsGoal({ data, height = 260 }: { data: { label: string; score: number | null; goal: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={TICK} />
        <YAxis tick={TICK} unit="%" domain={[0, 100]} />
        <Tooltip {...TIP} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="score" name="Best score" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="goal" name="Pass goal" fill="var(--muted-foreground)" fillOpacity={0.25} radius={[4, 4, 0, 0]} />
        <ReferenceLine y={60} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
      </BarChart>
    </ResponsiveContainer>
  );
}
