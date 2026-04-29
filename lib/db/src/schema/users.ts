import { pgTable, serial, text, integer, boolean, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "employee"] }).notNull().default("employee"),
  isLocked: boolean("is_locked").notNull().default(false),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  downloadSize: real("download_size").notNull().default(0),
  activity: text("activity").notNull().default("Browsing"),
  anomalyStatus: text("anomaly_status", { enum: ["Normal", "Suspicious", "Unknown"] }).notNull().default("Unknown"),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
