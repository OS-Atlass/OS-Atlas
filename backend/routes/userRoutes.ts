import express, { Response } from "express";
import { verifyToken, AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";

const router = express.Router();

router.get(
  "/profile",
  verifyToken as express.RequestHandler,
  async (req: express.Request, res: Response) => {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const user = await User.findById(authReq.user.id);
      if (!user)
        return res.status(404).json({ message: "User Not Found" });
      res.json(user);
    } catch (error: any) {
      res
        .status(500)
        .json({
          message: "Error Fetching profile",
          error: error.message,
        });
    }
  }
);

export default router;

