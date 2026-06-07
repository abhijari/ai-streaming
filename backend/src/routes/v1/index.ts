import { Router } from "express";
import { chatRouter } from "./chat.routes.js";
import { conversationsRouter } from "./conversations.routes.js";

export const v1Router = Router();

v1Router.use(chatRouter);
v1Router.use(conversationsRouter);
