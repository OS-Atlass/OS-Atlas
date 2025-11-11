import express, { Request, Response } from "express";
import mongoose from "mongoose";

const router = express.Router();

router.get("/health", (req: Request, res: Response) => {
  const healthStatus = {
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
  };

  res.json(healthStatus);
});

export default router;
