import { requireAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/domain/settings";
import { Card, PageHeader } from "@/components/ui";
import { providerStatus } from "@/lib/services/pronunciation";
import { SettingsForm } from "./settings-form";

export default async function AppSettingsPage() {
  await requireAdmin("admin");
  const s = await getSettings();
  return (
    <>
      <PageHeader title="App settings" subtitle="Changes reach the app within about 30 seconds." />
      <Card className="max-w-3xl"><SettingsForm s={s} providers={providerStatus()} /></Card>
    </>
  );
}
