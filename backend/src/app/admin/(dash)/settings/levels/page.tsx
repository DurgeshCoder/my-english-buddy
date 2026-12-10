import { requireAdmin } from "@/lib/admin";
import { getLevels } from "@/lib/domain/settings";
import { Card, PageHeader } from "@/components/ui";
import { LevelsForm } from "./levels-form";

export default async function LevelsSettingsPage() {
  await requireAdmin("admin");
  const levels = await getLevels();
  return (
    <>
      <PageHeader title="Levels" subtitle="The 10-level reading ladder shared by every stream." />
      <Card><LevelsForm levels={levels} /></Card>
    </>
  );
}
