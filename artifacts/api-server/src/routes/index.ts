import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import logsRouter from "./logs.js";
import anomalyRouter from "./anomaly.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(logsRouter);
router.use(anomalyRouter);

export default router;
