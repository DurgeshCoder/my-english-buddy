import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * App-side copy of each signed-in person. Accounts and sessions live in Neon Managed
 * Better Auth (schema `neon_auth`, managed by Neon); this row is created or refreshed
 * from the session the first time a person calls the API, so app tables can reference it.
 */
export const learners = pgTable("learners", {
  id: text("id").primaryKey(), // Neon Auth user id
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
});

/** Admin dashboard access, by email: admin | editor | viewer. */
export const staff = pgTable("staff", {
  email: text("email").primaryKey(),
  role: text("role").notNull(),
  addedBy: text("added_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
