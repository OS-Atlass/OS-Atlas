import express, { Request, Response } from "express";
import Wishlist from "../models/Wishlist.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get user's wishlist
router.get("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    let wishlist = await Wishlist.findOne({ user_id: userId }).populate(
      "items.organization_id",
      "name slug url image_url description category topics technologies participation github_url community_health"
    );

    if (!wishlist) {
      // Create empty wishlist if it doesn't exist
      wishlist = await Wishlist.create({ user_id: userId, items: [] });
    }

    res.json({ wishlist });
  } catch (error: any) {
    console.error("Error fetching wishlist:", error);
    res.status(500).json({ error: "Failed to fetch wishlist", message: error.message });
  }
});

// Add organization to wishlist
router.post("/add", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { organization_id, notes } = req.body;
    if (!organization_id) {
      return res.status(400).json({ error: "organization_id is required" });
    }

    let wishlist = await Wishlist.findOne({ user_id: userId });

    if (!wishlist) {
      // Create new wishlist with this item
      wishlist = await Wishlist.create({
        user_id: userId,
        items: [{ organization_id, notes, added_at: new Date() }],
      });
    } else {
      // Check if already in wishlist
      const exists = wishlist.items.some(
        (item) => item.organization_id.toString() === organization_id
      );

      if (exists) {
        return res.status(400).json({ error: "Organization already in wishlist" });
      }

      // Add to wishlist
      wishlist.items.push({ organization_id, notes, added_at: new Date() });
      await wishlist.save();
    }

    // Populate and return updated wishlist
    await wishlist.populate(
      "items.organization_id",
      "name slug url image_url description category topics technologies participation github_url community_health"
    );

    res.json({ message: "Added to wishlist", wishlist });
  } catch (error: any) {
    console.error("Error adding to wishlist:", error);
    res.status(500).json({ error: "Failed to add to wishlist", message: error.message });
  }
});

// Remove organization from wishlist
router.post("/remove", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { organization_id } = req.body;
    if (!organization_id) {
      return res.status(400).json({ error: "organization_id is required" });
    }

    const wishlist = await Wishlist.findOne({ user_id: userId });
    if (!wishlist) {
      return res.status(404).json({ error: "Wishlist not found" });
    }

    // Remove from wishlist
    wishlist.items = wishlist.items.filter(
      (item) => item.organization_id.toString() !== organization_id
    );
    await wishlist.save();

    // Populate and return updated wishlist
    await wishlist.populate(
      "items.organization_id",
      "name slug url image_url description category topics technologies participation github_url community_health"
    );

    res.json({ message: "Removed from wishlist", wishlist });
  } catch (error: any) {
    console.error("Error removing from wishlist:", error);
    res.status(500).json({ error: "Failed to remove from wishlist", message: error.message });
  }
});

// Update notes for a wishlist item
router.patch("/notes", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { organization_id, notes } = req.body;
    if (!organization_id) {
      return res.status(400).json({ error: "organization_id is required" });
    }

    const wishlist = await Wishlist.findOne({ user_id: userId });
    if (!wishlist) {
      return res.status(404).json({ error: "Wishlist not found" });
    }

    // Update notes
    const item = wishlist.items.find(
      (item) => item.organization_id.toString() === organization_id
    );

    if (!item) {
      return res.status(404).json({ error: "Organization not in wishlist" });
    }

    item.notes = notes;
    await wishlist.save();

    // Populate and return updated wishlist
    await wishlist.populate(
      "items.organization_id",
      "name slug url image_url description category topics technologies participation github_url community_health"
    );

    res.json({ message: "Notes updated", wishlist });
  } catch (error: any) {
    console.error("Error updating notes:", error);
    res.status(500).json({ error: "Failed to update notes", message: error.message });
  }
});

// Check if organization is in user's wishlist
router.get("/check/:organizationId", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { organizationId } = req.params;

    const wishlist = await Wishlist.findOne({ user_id: userId });
    if (!wishlist) {
      return res.json({ in_wishlist: false });
    }

    const exists = wishlist.items.some(
      (item) => item.organization_id.toString() === organizationId
    );

    res.json({ in_wishlist: exists });
  } catch (error: any) {
    console.error("Error checking wishlist:", error);
    res.status(500).json({ error: "Failed to check wishlist", message: error.message });
  }
});

export default router;


