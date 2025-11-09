import express, { Request, Response } from "express";

const router = express.Router();

router.get("/health", (req: Request, res: Response) => {
  res.json({ status: "OK", message: "Server is running like Butter" });
});

export default router;

