import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, securityLogsTable } from "@workspace/db";
import { requireAdmin } from "../lib/auth.js";

const router: IRouter = Router();

router.get("/logs", requireAdmin, async (req, res) => {
  try {
    const logs = await db
      .select()
      .from(securityLogsTable)
      .orderBy(desc(securityLogsTable.timestamp))
      .limit(200);

    res.json(
      logs.map((log) => ({
        id: log.id,
        username: log.username,
        action: log.action,
        status: log.status,
        ipAddress: log.ipAddress,
        timestamp: log.timestamp.toISOString(),
        details: log.details ?? null,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Get security logs error");
    res.status(500).json({ error: "InternalError", message: "An error occurred" });
  }
});

export default router;
