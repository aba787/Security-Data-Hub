import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const securityLogsTable = pgTable("security_logs", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  action: text("action").notNull(),
  status: text("status", { enum: ["success", "failure", "warning", "locked"] }).notNull(),
  ipAddress: text("ip_address").notNull(),
  details: text("details"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const insertSecurityLogSchema = createInsertSchema(securityLogsTable).omit({ id: true, timestamp: true });
export type InsertSecurityLog = z.infer<typeof insertSecurityLogSchema>;
export type SecurityLog = typeof securityLogsTable.$inferSelect;
