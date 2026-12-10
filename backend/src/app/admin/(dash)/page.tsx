import { Activity, BookOpenCheck, Flame, GraduationCap, Mic, Trophy, UserPlus, Unlock } from "lucide-react";
import { overview } from "@/lib/analytics";
import { Card, PageHeader, Stat, pct } from "@/components/ui";
import { TrendChart } from "@/components/charts";
import { SetupCard } from "./setup-card";

export default async function OverviewPage() {
  const o = await overview();
  const retention = o.retentionCohort ? (o.retained / o.retentionCohort) * 100 : null;
  const conversion = o.passedL3 ? (o.withAccess / o.passedL3) * 100 : null;
  return (
    <>
      <PageHeader title="Overview" subtitle="Learners and practice across the app. Times are in IST." />
      <SetupCard />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat index={0} icon={<GraduationCap />} label="Learners" value={o.learners} hint={`+${o.new7} in the last 7 days`} />
        <Stat index={1} icon={<Activity />} label="Active today" value={o.dau} hint={`${o.mau} active in the last 30 days`} />
        <Stat index={2} icon={<Flame />} label="Day-7 retention" value={retention ?? "—"} suffix="%" hint={`Of ${o.retentionCohort} learners who joined 7–37 days ago · goal 25%`} tone={retention !== null && retention >= 25 ? "good" : "default"} />
        <Stat index={3} icon={<Unlock />} label="Access beyond Level 3" value={conversion ?? "—"} suffix="%" hint={`${o.withAccess} with access of ${o.passedL3} who passed L3 · goal 5%`} />
        <Stat index={4} icon={<BookOpenCheck />} label="Reading attempts · 7 days" value={o.reading7} hint={`Average accuracy ${pct(o.acc7)}`} />
        <Stat index={5} icon={<Mic />} label="Speaking answers · 7 days" value={o.speaking7} />
        <Stat index={6} icon={<Trophy />} label="Levels passed · 7 days" value={o.passes7} hint="Reading and speaking" tone="good" />
        <Stat index={7} icon={<UserPlus />} label="New sign-ups · 7 days" value={o.new7} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card index={8} title="Daily activity · last 30 days">
          <TrendChart data={o.daily} series={[{ key: "active", name: "Active learners" }, { key: "reading", name: "Reading attempts" }, { key: "speaking", name: "Speaking answers" }]} />
        </Card>
        <Card index={9} title="New sign-ups · last 30 days">
          <TrendChart data={o.daily} series={[{ key: "signups", name: "Sign-ups" }]} />
        </Card>
      </div>
    </>
  );
}
