import express from "express";
import { signup, login, getMe, updateProfile } from "../controllers/auth.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", isAuthenticated, getMe);
router.patch("/profile", isAuthenticated, updateProfile);
router.put("/profile", isAuthenticated, updateProfile);

export default router;