import express, { Request, Response } from "express";
import ProgramTimeline from "../models/ProgramTimeline.js";

const router = express.Router();

// Simple in-memory cache (5 minute TTL)
const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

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

// GET all program timelines (optionally filtered by year)
// Returns timelines with dynamically calculated is_active field
router.get("/", async (req: Request, res: Response) => {
  try {
    const { year, program } = req.query;
    
    // Create cache key
    const cacheKey = `timeline:${year || "all"}:${program || "all"}`;
    const cached = getCached<{ timelines: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    const query: any = {};
    if (year) {
      const yearNum = parseInt(year as string);
      if (!isNaN(yearNum)) {
        query.year = yearNum;
      }
    }
    if (program) {
      query.program = program;
    }

    const timelines = await ProgramTimeline.find(query)
      .select("program year phases application_url official_url")
      .sort({ year: -1, program: 1 })
      .lean();

    // Dynamically calculate is_active for each timeline based on phase dates
    const timelinesWithActiveStatus = timelines.map((timeline) => {
      const hasActivePhase = timeline.phases.some((phase) => {
        const start = new Date(phase.start_date);
        const end = new Date(phase.end_date);
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        return currentDate >= start && currentDate <= end;
      });

      return {
        ...timeline,
        is_active: hasActivePhase, // Dynamically calculated
      };
    });

    const result = { timelines: timelinesWithActiveStatus };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching timelines:", error);
    res.status(500).json({ error: "Failed to fetch timelines", message: errorMessage });
  }
});

// GET active programs (dynamically calculated based on phase dates)
router.get("/active", async (req: Request, res: Response) => {
  try {
    const cacheKey = "timeline:active";
    const cached = getCached<{ activePrograms: unknown[] }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();

    // Get all timelines for current and next year
    const timelines = await ProgramTimeline.find({
      $or: [
        { year: currentYear },
        { year: currentYear + 1 },
      ],
    })
      .select("program year phases application_url")
      .sort({ program: 1 })
      .lean();

    // Dynamically check if any phase is currently active based on dates
    const activePrograms = timelines.filter((timeline) => {
      // Check if any phase is currently active
      return timeline.phases.some((phase) => {
        const start = new Date(phase.start_date);
        const end = new Date(phase.end_date);
        // Normalize dates for accurate comparison
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        currentDate.setHours(0, 0, 0, 0);
        return currentDate >= start && currentDate <= end;
      });
    });

    const result = { activePrograms };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching active programs:", error);
    res.status(500).json({ error: "Failed to fetch active programs", message: errorMessage });
  }
});

// GET upcoming deadlines (phases ending in the next 30 days)
router.get("/upcoming", async (req: Request, res: Response) => {
  try {
    const currentDate = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(currentDate.getDate() + 30);

    const timelines = await ProgramTimeline.find({
      year: { $gte: currentDate.getFullYear() },
    }).lean();

    const upcomingDeadlines: Array<{
      program: string;
      year: number;
      phase: {
        name: string;
        end_date: Date;
        description?: string;
      };
      days_remaining: number;
    }> = [];

    timelines.forEach((timeline) => {
      timeline.phases.forEach((phase) => {
        const endDate = new Date(phase.end_date);
        if (endDate >= currentDate && endDate <= thirtyDaysFromNow) {
          const daysRemaining = Math.ceil(
            (endDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
          );
          upcomingDeadlines.push({
            program: timeline.program,
            year: timeline.year,
            phase: {
              name: phase.name,
              end_date: endDate,
              description: phase.description,
            },
            days_remaining: daysRemaining,
          });
        }
      });
    });

    // Sort by days remaining (soonest first)
    upcomingDeadlines.sort((a, b) => a.days_remaining - b.days_remaining);

    res.json({ upcomingDeadlines });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching upcoming deadlines:", error);
    res.status(500).json({ error: "Failed to fetch upcoming deadlines", message: errorMessage });
  }
});

// POST create or update a program timeline (admin only - for now, no auth)
// is_active is ignored and will be calculated dynamically based on phase dates
router.post("/", async (req: Request, res: Response) => {
  try {
    const { program, year, phases, application_url, official_url } = req.body;

    if (!program || !year || !phases || !Array.isArray(phases)) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Calculate is_active dynamically based on current date and phase dates
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    const hasActivePhase = phases.some((phase: { start_date: string | Date; end_date: string | Date }) => {
      const start = new Date(phase.start_date);
      const end = new Date(phase.end_date);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return currentDate >= start && currentDate <= end;
    });

    const timeline = await ProgramTimeline.findOneAndUpdate(
      { program, year },
      {
        program,
        year,
        phases,
        application_url,
        official_url,
        is_active: hasActivePhase, // Dynamically calculated
      },
      { upsert: true, new: true }
    );

    res.json({ timeline });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating/updating timeline:", error);
    res.status(500).json({ error: "Failed to create/update timeline", message: errorMessage });
  }
});

export default router;

