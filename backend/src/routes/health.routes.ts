import { Router } from "express";
import { prisma } from "../lib/prisma.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  let dbStatus: "up" | "down" = "down";
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "up";
  } catch {
    dbStatus = "down";
  }

  const status = dbStatus === "up" ? "healthy" : "degraded";
  res.status(dbStatus === "up" ? 200 : 503).json({
    status,
    timestamp: new Date().toISOString(),
    services: {
      api: "up",
      database: dbStatus,
    },
  });
});
