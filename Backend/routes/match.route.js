import express from "express";
import { getMatches, getMatchBalls, simulateBall } from "../controllers/match.controller.js";
import { isAuthenticated, requireAdmin } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.get("/", getMatches);
router.get("/:id/balls", getMatchBalls);
router.post("/:id/simulate", isAuthenticated, requireAdmin, simulateBall);

export default router;