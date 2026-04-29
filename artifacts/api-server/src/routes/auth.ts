import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable, securityLogsTable } from "@workspace/db";
import { LoginBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth.js";
import type { Request } from "express";

const router: IRouter = Router();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  return req.socket.remoteAddress ?? "unknown";
}

router.post("/auth/login", async (req, res) => {
  try {
    const parsed = LoginBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "ValidationError", message: "Invalid input provided" });
      return;
    }

    const { username, password } = parsed.data;
    const ip = getClientIp(req);

    // Sanitize username - prevent XSS / SQL injection at input layer
    const sanitizedUsername = username.replace(/[<>'";&]/g, "").trim();
    if (sanitizedUsername.length === 0 || sanitizedUsername.length > 50) {
      res.status(400).json({ error: "ValidationError", message: "Invalid username format" });
      return;
    }

    const users = await db.select().from(usersTable).where(eq(usersTable.username, sanitizedUsername));
    const user = users[0];

    if (!user) {
      await db.insert(securityLogsTable).values({
        username: sanitizedUsername,
        action: "Login attempt",
        status: "failure",
        ipAddress: ip,
        details: "User not found",
      });
      res.status(401).json({ error: "Unauthorized", message: "Invalid username or password" });
      return;
    }

    if (user.isLocked) {
      await db.insert(securityLogsTable).values({
        username: user.username,
        action: "Login attempt on locked account",
        status: "locked",
        ipAddress: ip,
        details: "Account is locked due to too many failed attempts",
      });
      res.status(403).json({ error: "AccountLocked", message: "Account is locked due to too many failed login attempts" });
      return;
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);

    if (!passwordValid) {
      const newFailedAttempts = user.failedAttempts + 1;
      const shouldLock = newFailedAttempts >= 3;

      await db
        .update(usersTable)
        .set({
          failedAttempts: newFailedAttempts,
          isLocked: shouldLock,
        })
        .where(eq(usersTable.id, user.id));

      await db.insert(securityLogsTable).values({
        username: user.username,
        action: "Failed login attempt",
        status: shouldLock ? "locked" : "failure",
        ipAddress: ip,
        details: shouldLock
          ? `Account locked after ${newFailedAttempts} failed attempts`
          : `Failed attempt ${newFailedAttempts} of 3`,
      });

      if (shouldLock) {
        res.status(403).json({ error: "AccountLocked", message: "Account has been locked due to too many failed login attempts" });
        return;
      }

      res.status(401).json({ error: "Unauthorized", message: `Invalid username or password. ${3 - newFailedAttempts} attempt(s) remaining before lockout.` });
      return;
    }

    // Successful login — reset failed attempts
    await db
      .update(usersTable)
      .set({ failedAttempts: 0, lastLogin: new Date() })
      .where(eq(usersTable.id, user.id));

    await db.insert(securityLogsTable).values({
      username: user.username,
      action: "Successful login",
      status: "success",
      ipAddress: ip,
      details: `Role: ${user.role}`,
    });

    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.role = user.role as "admin" | "employee";

    res.json({
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        isLocked: user.isLocked,
      },
      message: "Login successful",
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "InternalError", message: "An error occurred during login" });
  }
});

router.post("/auth/logout", requireAuth, async (req, res) => {
  try {
    const ip = getClientIp(req);
    const username = req.session.username ?? "unknown";

    await db.insert(securityLogsTable).values({
      username,
      action: "Logout",
      status: "success",
      ipAddress: ip,
      details: "User logged out",
    });

    req.session.destroy((err) => {
      if (err) {
        req.log.error({ err }, "Session destroy error");
      }
      res.json({ message: "Logged out successfully" });
    });
  } catch (err) {
    req.log.error({ err }, "Logout error");
    res.status(500).json({ error: "InternalError", message: "An error occurred during logout" });
  }
});

router.get("/auth/me", requireAuth, async (req, res) => {
  try {
    const users = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId!));
    const user = users[0];

    if (!user) {
      req.session.destroy(() => {});
      res.status(401).json({ error: "Unauthorized", message: "User session invalid" });
      return;
    }

    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      isLocked: user.isLocked,
    });
  } catch (err) {
    req.log.error({ err }, "Get me error");
    res.status(500).json({ error: "InternalError", message: "An error occurred" });
  }
});

export default router;
