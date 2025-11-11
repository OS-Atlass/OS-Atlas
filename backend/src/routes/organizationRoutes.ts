import express from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as organizationController from "../controllers/organizationController.js";

const router = express.Router();

// GET filter options (for populating filter dropdowns) - must be before /:slug
router.get("/filters/options", asyncHandler(organizationController.getFilterOptionsController));

// GET all organizations with filtering and search
router.get("/", asyncHandler(organizationController.getAllOrganizations));

// GET single organization by slug
router.get("/:slug", asyncHandler(organizationController.getOrganizationBySlug));

export default router;
