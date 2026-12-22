import express from "express";
import {
  createPrediction,
  getLeaderboard,
} from "../controllers/prediction.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/:id/predictions", isAuthenticated, createPrediction);
router.get("/:id/leaderboard", getLeaderboard);

export default router;
