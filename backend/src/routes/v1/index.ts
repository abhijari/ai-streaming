import { Router } from "express";
import { chatRouter } from "./chat.routes.js";
import { conversationsRouter } from "./conversations.routes.js";
import { providersRouter } from "./providers.routes.js";

export const v1Router = Router();

v1Router.use(chatRouter);
v1Router.use(conversationsRouter);
v1Router.use(providersRouter);
