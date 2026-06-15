import { Router } from "express";
import { chatRouter } from "./chat.routes.js";

export const v2Router = Router();

v2Router.use(chatRouter);