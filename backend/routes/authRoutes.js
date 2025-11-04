import express from "express";
import passport from "passport";
import jwt from "jsonwebtoken";

const router = express.Router();

//Github Login
router.get("/github", passport.authenticate("github", { scope: ["user:email"] }));

//Github CallBack
router.get(
  "/github/callback",
  passport.authenticate("github", { failureRedirect: "/login" }),
  (req, res) => {
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECERT, { expiresIn: "8h" });
    res.json({ message: "Login Successful", user: req.user, token });
  }
);

export default router;
