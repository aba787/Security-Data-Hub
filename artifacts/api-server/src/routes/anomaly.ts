import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { requireAdmin } from "../lib/auth.js";
import { runIsolationForest } from "../lib/anomaly.js";

const router: IRouter = Router();

router.get("/anomaly/results", requireAdmin, async (req, res) => {
  try {
    const users = await db.select().from(usersTable);

    const dataPoints = users.map((u) => ({
      userId: u.id,
      username: u.username,
      downloadSize: u.downloadSize,
      failedAttempts: u.failedAttempts,
    }));

    const results = runIsolationForest(dataPoints);

    res.json(
      results.map((r) => ({
        userId: r.userId,
        username: r.username,
        downloadSize: r.downloadSize,
        failedAttempts: r.failedAttempts,
        anomalyScore: Math.round(r.anomalyScore * 1000) / 1000,
        prediction: r.prediction,
        label: r.label,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Get anomaly results error");
    res.status(500).json({ error: "InternalError", message: "An error occurred" });
  }
});

export default router;
