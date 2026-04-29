import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { requireAuth, requireAdmin } from "../lib/auth.js";

const router: IRouter = Router();

function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    isLocked: user.isLocked,
    failedAttempts: user.failedAttempts,
    downloadSize: user.downloadSize,
    activity: user.activity,
    anomalyStatus: user.anomalyStatus,
    lastLogin: user.lastLogin ? user.lastLogin.toISOString() : null,
  };
}

router.get("/users", requireAdmin, async (req, res) => {
  try {
    const users = await db.select().from(usersTable).orderBy(usersTable.id);
    res.json(users.map(formatUser));
  } catch (err) {
    req.log.error({ err }, "Get users error");
    res.status(500).json({ error: "InternalError", message: "An error occurred" });
  }
});

router.get("/users/stats", requireAdmin, async (req, res) => {
  try {
    const users = await db.select().from(usersTable);
    const totalUsers = users.length;
    const lockedAccounts = users.filter((u) => u.isLocked).length;
    const suspiciousUsers = users.filter((u) => u.anomalyStatus === "Suspicious").length;
    const normalUsers = users.filter((u) => u.anomalyStatus === "Normal").length;

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentLogins = users.filter(
      (u) => u.lastLogin && u.lastLogin > oneHourAgo,
    ).length;

    res.json({
      totalUsers,
      lockedAccounts,
      suspiciousUsers,
      normalUsers,
      recentLogins,
    });
  } catch (err) {
    req.log.error({ err }, "Get user stats error");
    res.status(500).json({ error: "InternalError", message: "An error occurred" });
  }
});

router.get("/users/me", requireAuth, async (req, res) => {
  try {
    const users = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId!));
    const user = users[0];

    if (!user) {
      res.status(404).json({ error: "NotFound", message: "User not found" });
      return;
    }

    res.json(formatUser(user));
  } catch (err) {
    req.log.error({ err }, "Get my profile error");
    res.status(500).json({ error: "InternalError", message: "An error occurred" });
  }
});

export default router;
