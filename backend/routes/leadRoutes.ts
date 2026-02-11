import express from "express";
import Lead from "../models/Lead.js";

const router = express.Router();

// @route   POST /api/leads
// @desc    Create a new lead
// @access  Public
router.post("/", async (req, res) => {
  try {
    const { name, email, mobile } = req.body;

    if (!name || !email || !mobile) {
      return res.status(400).json({ message: "Please provide all fields" });
    }

    // Check if lead already exists
    const existingLead = await Lead.findOne({ email });
    if (existingLead) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const newLead = new Lead({
      name,
      email,
      mobile,
    });

    await newLead.save();

    res.status(201).json({ message: "Lead saved successfully", lead: newLead });
  } catch (error) {
    console.error("Error saving lead:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/leads/check/:email
// @desc    Check if email exists in leads collection
// @access  Public (or Protected if you want to require auth)
router.get("/check/:email", async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Check if lead exists (case-insensitive)
    const lead = await Lead.findOne({
      email: { $regex: new RegExp(`^${email}$`, "i") },
    });

    res.json({
      isLead: !!lead,
      email: email.toLowerCase(),
    });
  } catch (error) {
    console.error("Error checking lead status:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
