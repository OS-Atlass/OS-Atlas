import express from "express";
const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running like Butter" });
});

export default router;
