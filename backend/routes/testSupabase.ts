import express, { Request, Response } from "express";
import { supabaseAdmin } from "../config/supabase.js";

const router = express.Router();

// Test endpoint to verify Supabase configuration
router.get("/test", async (req: Request, res: Response) => {
  try {
    if (!supabaseAdmin) {
      return res.status(500).json({
        error: "Supabase admin client is not configured",
        configured: false,
        url: process.env.SUPABASE_URL || "not set",
        serviceKeyPresent: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      });
    }

    // Try a simple operation to test the connection
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });

    if (error) {
      return res.status(500).json({
        error: "Supabase connection test failed",
        configured: true,
        supabaseError: error.message,
        errorDetails: error,
      });
    }

    return res.json({
      success: true,
      configured: true,
      message: "Supabase connection is working",
      userCount: data?.users?.length || 0,
    });
  } catch (error: any) {
    return res.status(500).json({
      error: "Test failed",
      message: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
});

export default router;

