import express from "express";
import {
    createSubscription,
    cancelSubscription,
    getSubscriptionStatus,
    getSubscriptionDetails,
} from "../controllers/subscriptionController";
import { authMiddleware as protect } from "../middleware/authMiddleware";

const router = express.Router();

router.use(protect); // All subscription routes require authentication

router.post("/create", createSubscription);
router.post("/cancel", cancelSubscription);
router.get("/status", getSubscriptionStatus);
router.get("/details", getSubscriptionDetails);

export default router;
