import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as userController from "../controllers/userController.js";
import { AuthRequest } from "../types/index.js";

const router = express.Router();

router.get(
  "/profile",
  verifyToken as express.RequestHandler,
  asyncHandler((req, res, next) => userController.getUserProfile(req as AuthRequest, res))
);

export default router;
