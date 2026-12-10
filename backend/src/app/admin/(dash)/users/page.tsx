import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { setRole } from "@/app/admin/actions";
import { Badge, Card, PageHeader, Table, btn, btnSecondary, fmtDate, input, label } from "@/components/ui";

export default async function UsersPage() {
  const me = await requireAdmin("admin");
  const staff = await db.select().from(schema.staff).orderBy(desc(schema.staff.createdAt));
  return (
    <>
      <PageHeader title="Admin users" subtitle="Admins manage everything; editors manage content; viewers see analytics and reports." />
      <Card title="Add someone or change a role">
        <form action={setRole} className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
          <div><label className={label}>Email</label><input name="email" type="email" required className={input} placeholder="teacher@college.edu" /></div>
          <div><label className={label}>Role</label>
            <select name="role" className={input}><option value="viewer">Viewer</option><option value="editor">Editor</option><option value="admin">Admin</option></select></div>
          <div className="flex items-end"><button className={btn}>Save</button></div>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">They sign in at /admin/login with a code sent to that email.</p>
      </Card>
      <Card title="Team" className="mt-6">
        <Table head={["Email", "Role", "Added by", "Since", ""]}
          rows={staff.map((s) => [s.email, <Badge key="r" tone={s.role === "admin" ? "indigo" : "slate"}>{s.role}</Badge>, s.addedBy ?? "—", fmtDate(s.createdAt),
            s.email === me.email ? <span key="y" className="text-xs text-muted-foreground">You</span> : (
              <form key="f" action={setRole}><input type="hidden" name="email" value={s.email} /><input type="hidden" name="role" value="none" /><button className={btnSecondary}>Remove access</button></form>
            )])} />
      </Card>
    </>
  );
}
