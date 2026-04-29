import bcrypt from "bcryptjs";
import { db, usersTable, securityLogsTable } from "@workspace/db";
import { logger } from "./lib/logger.js";

const SALT_ROUNDS = 12;

async function seed() {
  logger.info("Seeding database...");

  // Clear existing data
  await db.delete(securityLogsTable);
  await db.delete(usersTable);

  // Create the 5 scenario users with hashed passwords
  const users = [
    {
      username: "Aseel",
      password: "Admin@123",
      role: "admin" as const,
      downloadSize: 45.2,
      failedAttempts: 0,
      activity: "System Administration",
      anomalyStatus: "Normal" as const,
      isLocked: false,
    },
    {
      username: "Jana",
      password: "Jana@2024",
      role: "employee" as const,
      downloadSize: 9850.7,
      failedAttempts: 7,
      activity: "Large File Downloads",
      anomalyStatus: "Suspicious" as const,
      isLocked: false,
    },
    {
      username: "Heba",
      password: "Heba@2024",
      role: "employee" as const,
      downloadSize: 52.8,
      failedAttempts: 0,
      activity: "Email & Browsing",
      anomalyStatus: "Normal" as const,
      isLocked: false,
    },
    {
      username: "Lina",
      password: "Lina@2024",
      role: "employee" as const,
      downloadSize: 30.5,
      failedAttempts: 3,
      activity: "Document Access",
      anomalyStatus: "Normal" as const,
      isLocked: true,
    },
    {
      username: "Afnan",
      password: "Afnan@2024",
      role: "employee" as const,
      downloadSize: 67.1,
      failedAttempts: 0,
      activity: "Project Collaboration",
      anomalyStatus: "Normal" as const,
      isLocked: false,
    },
  ];

  for (const user of users) {
    const passwordHash = await bcrypt.hash(user.password, SALT_ROUNDS);
    await db.insert(usersTable).values({
      username: user.username,
      passwordHash,
      role: user.role,
      downloadSize: user.downloadSize,
      failedAttempts: user.failedAttempts,
      activity: user.activity,
      anomalyStatus: user.anomalyStatus,
      isLocked: user.isLocked,
      lastLogin: user.username === "Aseel" ? new Date() : null,
    });
    logger.info({ username: user.username }, "Created user");
  }

  // Seed some security logs
  const logs = [
    {
      username: "Jana",
      action: "Failed login attempt",
      status: "failure" as const,
      ipAddress: "192.168.1.105",
      details: "Failed attempt 1 of 3",
    },
    {
      username: "Jana",
      action: "Failed login attempt",
      status: "failure" as const,
      ipAddress: "192.168.1.105",
      details: "Failed attempt 2 of 3",
    },
    {
      username: "Jana",
      action: "Successful login",
      status: "success" as const,
      ipAddress: "192.168.1.105",
      details: "Role: employee",
    },
    {
      username: "Jana",
      action: "Large file download detected",
      status: "warning" as const,
      ipAddress: "192.168.1.105",
      details: "Downloaded 9850 MB — exceeds normal threshold",
    },
    {
      username: "Lina",
      action: "Failed login attempt",
      status: "failure" as const,
      ipAddress: "10.0.0.42",
      details: "Failed attempt 1 of 3",
    },
    {
      username: "Lina",
      action: "Failed login attempt",
      status: "failure" as const,
      ipAddress: "10.0.0.42",
      details: "Failed attempt 2 of 3",
    },
    {
      username: "Lina",
      action: "Failed login attempt",
      status: "locked" as const,
      ipAddress: "10.0.0.42",
      details: "Account locked after 3 failed attempts",
    },
    {
      username: "Aseel",
      action: "Successful login",
      status: "success" as const,
      ipAddress: "172.16.0.1",
      details: "Role: admin",
    },
    {
      username: "Heba",
      action: "Successful login",
      status: "success" as const,
      ipAddress: "192.168.1.88",
      details: "Role: employee",
    },
    {
      username: "Afnan",
      action: "Successful login",
      status: "success" as const,
      ipAddress: "192.168.2.10",
      details: "Role: employee",
    },
  ];

  for (const log of logs) {
    await db.insert(securityLogsTable).values(log);
  }

  logger.info("Seeding complete");
  process.exit(0);
}

seed().catch((err) => {
  logger.error({ err }, "Seed failed");
  process.exit(1);
});
