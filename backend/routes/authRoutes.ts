import express, { Request, Response } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";

const router = express.Router();

// Github Login
router.get(
  "/github",
  passport.authenticate("github", { scope: ["user:email"] })
);

// Github CallBack
router.get(
  "/github/callback",
  passport.authenticate("github", { failureRedirect: "/login" }),
  (req: Request, res: Response) => {
    const user = req.user as any;
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET!, {
      expiresIn: "8h",
    });
    res.json({ message: "Login Successful", user, token });
  }
);

export default router;

