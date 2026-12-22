import express from "express";
import { postChat, getChatMessages } from "../controllers/chat.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";
import { chatRateLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.post("/:id/chat", isAuthenticated, chatRateLimiter, postChat);
router.get("/:id/chat", getChatMessages);

export default router;
