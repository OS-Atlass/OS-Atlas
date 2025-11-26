import express, { Request, Response } from "express";
import Wishlist from "../models/Wishlist.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import Activity from "../models/Activity.js";
import { canAccessFeature } from "../utils/subscriptionUtils.js";

const router = express.Router();

// Simple in-memory cache (2 minute TTL for wishlist - user-specific)
const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 2 * 60 * 1000; // 2 minutes

function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) {
    return cached.data as T;
  }
  cache.delete(key);
  return null;
}

function setCache(key: string, data: unknown): void {
  cache.set(key, { data, expires: Date.now() + CACHE_TTL });
}

function clearUserCache(userId: string): void {
  // Clear all cache entries for this user
  for (const [key] of cache.entries()) {
    if (key.startsWith(`wishlist:${userId}:`)) {
      cache.delete(key);
    }
  }
}

// Get user's wishlist
router.get("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Check pro subscription
    const hasAccess = await canAccessFeature(userId.toString(), "pro");
    if (!hasAccess) {
      return res.status(403).json({
        error: "Pro subscription required",
        message:
          "Wishlist feature requires a Pro subscription. Please subscribe to access wishlist features.",
      });
    }

    // Check cache
    const cacheKey = `wishlist:${userId}:main`;
    const cached = getCached<{ wishlist: unknown }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    // Use findOneAndUpdate with upsert to atomically get or create wishlist
    let wishlist = await Wishlist.findOneAndUpdate(
      { user_id: userId },
      { $setOnInsert: { user_id: userId, items: [] } },
      { upsert: true, new: true }
    );

    // Populate after getting the document
    await wishlist.populate(
      "items.organization_id",
      "name slug url image_url description category topics technologies participation github_url community_health"
    );

    const result = { wishlist };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: any) {
    // Handle duplicate key error gracefully (race condition)
    if (error.code === 11000) {
      // Wishlist was created by another request, just fetch it
      const userId = req.user?._id;
      const wishlist = await Wishlist.findOne({ user_id: userId }).populate(
        "items.organization_id",
        "name slug url image_url description category topics technologies participation github_url community_health"
      );
      const result = { wishlist };
      if (userId) {
        setCache(`wishlist:${userId}:main`, result);
      }
      return res.json(result);
    }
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

    // Check pro subscription
    const hasAccess = await canAccessFeature(userId.toString(), "pro");
    if (!hasAccess) {
      return res.status(403).json({
        error: "Pro subscription required",
        message:
          "Wishlist feature requires a Pro subscription. Please subscribe to access wishlist features.",
      });
    }

    const { organization_id, notes } = req.body;
    if (!organization_id) {
      return res.status(400).json({ error: "organization_id is required" });
    }

    // Use findOneAndUpdate with upsert to atomically get or create wishlist
    // First, ensure wishlist exists
    let wishlist = await Wishlist.findOneAndUpdate(
      { user_id: userId },
      { $setOnInsert: { user_id: userId, items: [] } },
      { upsert: true, new: true }
    );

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

    // Populate and return updated wishlist
    await wishlist.populate(
      "items.organization_id",
      "name slug url image_url description category topics technologies participation github_url community_health"
    );

    // Clear cache for this user
    if (userId) {
      clearUserCache(userId.toString());
    }

    // Log activity with organization name
    // Fetch organization name before logging
    let orgName = organization_id;
    try {
      const Organization = (await import("../models/Organization.js")).default;
      const org = await Organization.findById(organization_id).select("name");
      if (org && org.name) {
        orgName = org.name;
      } else {
        console.warn(`Organization not found for ID: ${organization_id}`);
      }
    } catch (err) {
      console.error("Failed to fetch organization name for activity:", err);
    }

    await Activity.create({
      user: userId,
      action: "wishlist_add",
      details: `Added organization ${orgName} to wishlist`,
      ipAddress: req.ip,
    });

    res.json({ message: "Added to wishlist", wishlist });
  } catch (error: any) {
    // Handle duplicate key error gracefully (race condition)
    if (error.code === 11000) {
      // Wishlist was created by another request, retry the operation
      const userId = req.user?._id;
      const { organization_id, notes } = req.body;

      const wishlist = await Wishlist.findOne({ user_id: userId });
      if (!wishlist) {
        return res.status(500).json({ error: "Failed to create wishlist" });
      }

      // Check if already in wishlist
      const exists = wishlist.items.some(
        (item) => item.organization_id.toString() === organization_id
      );

      if (exists) {
        await wishlist.populate(
          "items.organization_id",
          "name slug url image_url description category topics technologies participation github_url community_health"
        );
        return res.json({ message: "Already in wishlist", wishlist });
      }

      // Add to wishlist
      wishlist.items.push({ organization_id, notes, added_at: new Date() });
      await wishlist.save();

      await wishlist.populate(
        "items.organization_id",
        "name slug url image_url description category topics technologies participation github_url community_health"
      );

      // Clear cache for this user
      if (userId) {
        clearUserCache(userId.toString());
      }

      return res.json({ message: "Added to wishlist", wishlist });
    }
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

    // Check pro subscription
    const hasAccess = await canAccessFeature(userId.toString(), "pro");
    if (!hasAccess) {
      return res.status(403).json({
        error: "Pro subscription required",
        message:
          "Wishlist feature requires a Pro subscription. Please subscribe to access wishlist features.",
      });
    }

    const { organization_id } = req.body;
    if (!organization_id) {
      return res.status(400).json({ error: "organization_id is required" });
    }

    const wishlist = await Wishlist.findOne({ user_id: userId });
    if (!wishlist) {
      return res.status(404).json({ error: "Wishlist not found" });
    }

    // Get organization name before removing
    let orgName = organization_id;
    try {
      const Organization = (await import("../models/Organization.js")).default;
      const org = await Organization.findById(organization_id).select("name");
      if (org && org.name) {
        orgName = org.name;
      } else {
        console.warn(`Organization not found for ID: ${organization_id}`);
      }
    } catch (err) {
      console.error("Failed to fetch organization name for activity:", err);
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

    // Clear cache for this user
    if (userId) {
      clearUserCache(userId.toString());
    }

    // Log activity with organization name (fire-and-forget, before sending response)
    Activity.create({
      user: userId,
      action: "wishlist_remove",
      details: `Removed organization ${orgName} from wishlist`,
      ipAddress: req.ip,
    }).catch((error) => {
      console.error("Failed to log activity for wishlist removal:", error);
    });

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

    // Check pro subscription
    const hasAccess = await canAccessFeature(userId.toString(), "pro");
    if (!hasAccess) {
      return res.status(403).json({
        error: "Pro subscription required",
        message:
          "Wishlist feature requires a Pro subscription. Please subscribe to access wishlist features.",
      });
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
    const item = wishlist.items.find((item) => item.organization_id.toString() === organization_id);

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

    // Clear cache for this user
    if (userId) {
      clearUserCache(userId.toString());
    }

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

    // Check pro subscription
    const hasAccess = await canAccessFeature(userId.toString(), "pro");
    if (!hasAccess) {
      return res.status(403).json({
        error: "Pro subscription required",
        message:
          "Wishlist feature requires a Pro subscription. Please subscribe to access wishlist features.",
      });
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
