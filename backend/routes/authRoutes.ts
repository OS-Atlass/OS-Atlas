import express, { Request, Response } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";

const router = express.Router();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Helper function to generate JWT and redirect
function handleAuthCallback(req: Request, res: Response, provider: string) {
  const user = req.user as any;
  if (!user) {
    return res.redirect(`${FRONTEND_URL}/login?error=authentication_failed`);
  }

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET!, {
    expiresIn: "7d",
  });

  // Redirect to frontend with token
  res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}&provider=${provider}`);
}

// GitHub OAuth Routes
router.get("/github", passport.authenticate("github", { scope: ["user:email"] }));

router.get(
  "/github/callback",
  passport.authenticate("github", {
    failureRedirect: `${FRONTEND_URL}/login?error=github_auth_failed`,
  }),
  (req: Request, res: Response) => {
    handleAuthCallback(req, res, "github");
  }
);

// Google OAuth Routes
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${FRONTEND_URL}/login?error=google_auth_failed`,
  }),
  (req: Request, res: Response) => {
    handleAuthCallback(req, res, "google");
  }
);

// Verify token endpoint
router.get("/verify", async (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };
    const User = (await import("../models/User.js")).default;
    const user = await User.findById(decoded.id).select("-__v");

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    res.json({ user, valid: true });
  } catch (error: any) {
    res.status(401).json({ error: "Invalid token", message: error.message });
  }
});

// Logout endpoint (client-side token removal)
router.post("/logout", (req: Request, res: Response) => {
  res.json({ message: "Logged out successfully" });
});

export default router;
