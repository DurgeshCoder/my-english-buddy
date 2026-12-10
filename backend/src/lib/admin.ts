import "server-only";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/env";
import { currentUser } from "@/lib/auth";

export type AdminRole = "viewer" | "editor" | "admin";
const RANK: Record<string, number> = { viewer: 1, editor: 2, admin: 3 };

/** Dashboard role for an email (bootstraps ADMIN_EMAILS as admins). */
export async function roleFor(email: string): Promise<AdminRole | null> {
  const [row] = await db.select().from(schema.staff).where(eq(schema.staff.email, email));
  if (row && RANK[row.role]) return row.role as AdminRole;
  if (env.adminEmails.includes(email)) {
    await db.insert(schema.staff).values({ email, role: "admin", addedBy: "ADMIN_EMAILS" }).onConflictDoUpdate({ target: schema.staff.email, set: { role: "admin" } });
    return "admin";
  }
  return null;
}

/** Signed-in dashboard user with at least `min` role, or redirect to login. */
export async function requireAdmin(min: AdminRole = "viewer") {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  const role = await roleFor(user.email);
  if (!role) redirect("/admin/login?denied=1");
  if (RANK[role] < RANK[min]) throw new Error("You don't have permission for this action.");
  return { id: user.id, email: user.email, name: user.name, role };
}

export async function audit(actor: { id: string; email: string }, action: string, target: string | null, details: Record<string, unknown> = {}) {
  await db.insert(schema.auditLog).values({ actorId: actor.id, actorEmail: actor.email, action, target, details });
}

export function canEdit(role: AdminRole) { return RANK[role] >= RANK.editor; }
export function isAdmin(role: AdminRole) { return role === "admin"; }
