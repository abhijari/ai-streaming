import { Router } from "express";
import { getConfiguredProviders } from "../../lib/llm/factory.js";

export const providersRouter = Router();

providersRouter.get("/providers", (_req, res) => {
  res.json({
    success: true,
    data: getConfiguredProviders(),
  });
});
