import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import User from "../models/User.js";

const router = express.Router();

router.get("/profile", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User Not Found" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Error Fetching profile", error: error.message });
  }
});

export default router;
