import { requireAdmin } from "@/lib/admin";
import { Toaster } from "@/components/ui/sonner";
import { SavedToast } from "@/components/saved-toast";
import { Nav } from "./nav";

export const dynamic = "force-dynamic";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin("viewer");
  return (
    <div className="min-h-screen bg-background lg:flex">
      <Nav role={me.role} email={me.email} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
      <Toaster />
      <SavedToast />
    </div>
  );
}
