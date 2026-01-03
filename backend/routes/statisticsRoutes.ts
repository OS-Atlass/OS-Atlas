import express, { Request, Response } from "express";
import Organization from "../models/Organization.js";
import User from "../models/User.js";
import { supabaseAdmin } from "../config/supabase.js";

const router = express.Router();

// Simple in-memory cache (15 minute TTL for better performance)
const cache = new Map<string, { data: unknown; expires: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

// Configurable pagination size for user count queries
const USER_COUNT_PER_PAGE = parseInt(process.env.USER_COUNT_PER_PAGE || "100", 10);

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

// GET statistics and analytics
router.get("/", async (req: Request, res: Response) => {
  try {
    const { program, year, technology } = req.query;

    // Create cache key
    const cacheKey = `stats:${program || "all"}:${year || "all"}:${technology || "none"}`;
    const cached = getCached<unknown>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    // Build match filter for aggregation
    const matchFilter: any = {};
    if (program) {
      matchFilter["participation.program"] = program;
    }
    if (year) {
      const yearNum = parseInt(year as string);
      matchFilter["participation.years"] = yearNum;
    }

    // Use MongoDB aggregation for much better performance
    // This processes data at the database level instead of in memory
    const organizations = await Organization.aggregate([
      { $match: matchFilter },
      {
        $project: {
          participation: 1,
          technologies: 1,
          name: 1,
          slug: 1,
        },
      },
    ]);

    // Pre-process data once for all calculations
    const programParam = program as string | undefined;
    const yearParam = year ? parseInt(year as string) : undefined;
    const techParam = technology as string | undefined;

    // Single pass to build all data structures
    const techCount: Record<string, number> = {};
    const programMap: Record<string, Set<string>> = {
      GSoC: new Set(),
      LFX: new Set(),
      SoB: new Set(),
      ESoC: new Set(),
    };
    const yearData: Record<number, Record<string, number>> = {};
    const orgActivity: Array<{ name: string; slug: string; years: number; programs: string[] }> =
      [];
    const techLower = techParam ? techParam.toLowerCase().trim() : null;
    const techGrowthData: Record<number, number> = {};

    // Optimized single pass through organizations
    // Process in batches to avoid blocking
    const BATCH_SIZE = 1000;
    for (let i = 0; i < organizations.length; i += BATCH_SIZE) {
      const batch = organizations.slice(i, i + BATCH_SIZE);

      for (const org of batch) {
        try {
          // Skip organizations without required fields
          if (!org || !org.slug || !org.name) {
            continue;
          }

          // Skip organizations without participation data
          if (!org.participation || !Array.isArray(org.participation)) {
            continue;
          }

          const programs = new Set<string>();
          let totalYears = 0;

          for (const participation of org.participation) {
            // Skip if participation is missing required fields
            if (!participation || !participation.program) {
              continue;
            }

            programs.add(participation.program);
            // Only add to programMap if it's a valid program
            programMap[participation.program]?.add(org.slug);

            // Safely handle years array
            if (participation.years && Array.isArray(participation.years)) {
              for (const y of participation.years) {
                if (typeof y !== "number" || isNaN(y)) continue;

                totalYears++;
                if (!yearData[y]) {
                  yearData[y] = { GSoC: 0, LFX: 0, SoB: 0, ESoC: 0 };
                }
                if (yearData[y][participation.program] !== undefined) {
                  yearData[y][participation.program] =
                    (yearData[y][participation.program] || 0) + 1;
                }

                // Technology growth calculation
                // Use dynamic year range based on available data instead of hard-coding
                if (techLower && org.technologies && Array.isArray(org.technologies)) {
                  const hasTech = org.technologies.some(
                    (tech: string) =>
                      tech && typeof tech === "string" && tech.toLowerCase().includes(techLower)
                  );
                  if (hasTech) {
                    // Include all years found in the data (not limited to 2020-2025)
                    techGrowthData[y] = (techGrowthData[y] || 0) + 1;
                  }
                }
              }
            }

            // Popular technologies
            if (
              (!programParam || participation.program === programParam) &&
              (!yearParam ||
                (participation.years &&
                  Array.isArray(participation.years) &&
                  participation.years.includes(yearParam)))
            ) {
              if (org.technologies && Array.isArray(org.technologies)) {
                for (const tech of org.technologies) {
                  if (tech && typeof tech === "string") {
                    const normalizedTech = tech.trim();
                    if (normalizedTech) {
                      techCount[normalizedTech] = (techCount[normalizedTech] || 0) + 1;
                    }
                  }
                }
              }
            }
          }

          orgActivity.push({
            name: org.name,
            slug: org.slug,
            years: totalYears,
            programs: Array.from(programs),
          });
        } catch (orgError) {
          // Log error but continue processing other organizations
          console.error(`Error processing organization ${org.name || org.slug}:`, orgError);
        }
      }
    }

    // 1. Most popular technologies
    const popularTechnologies = Object.entries(techCount)
      .map(([tech, count]) => ({ technology: tech, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    // 2. Technology growth
    // Dynamically determine year range from available data
    const technologyGrowth =
      techParam && techParam.trim()
        ? (() => {
            // Get all years that have data, or default to recent years if none
            const yearsWithData = Object.keys(techGrowthData)
              .map(Number)
              .filter((y) => techGrowthData[y] > 0);
            const allYears = Object.keys(yearData).map(Number);

            // Use years with data if available, otherwise use all years from yearData, or default range
            const yearRange =
              yearsWithData.length > 0
                ? yearsWithData
                : allYears.length > 0
                  ? allYears
                  : [2020, 2021, 2022, 2023, 2024, 2025];

            const minYear = Math.min(...yearRange);
            const maxYear = Math.max(...yearRange);

            // Generate array of years from min to max
            return Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i).map(
              (y) => ({
                year: y,
                count: techGrowthData[y] || 0,
              })
            );
          })()
        : null;

    // 3. Cross-program participation
    const crossProgram: Array<{
      programs: string[];
      organizations: string[];
      count: number;
    }> = [];

    // Check all combinations
    const programPairs = [
      ["GSoC", "LFX"],
      ["GSoC", "SoB"],
      ["GSoC", "ESoC"],
      ["LFX", "SoB"],
      ["LFX", "ESoC"],
      ["SoB", "ESoC"],
    ];

    programPairs.forEach(([prog1, prog2]) => {
      const intersection = new Set([...programMap[prog1]].filter((x) => programMap[prog2].has(x)));
      if (intersection.size > 0) {
        crossProgram.push({
          programs: [prog1, prog2],
          organizations: Array.from(intersection),
          count: intersection.size,
        });
      }
    });

    // Three programs
    const threePrograms = [
      ["GSoC", "LFX", "SoB"],
      ["GSoC", "LFX", "ESoC"],
      ["GSoC", "SoB", "ESoC"],
      ["LFX", "SoB", "ESoC"],
    ];

    threePrograms.forEach(([prog1, prog2, prog3]) => {
      const intersection = new Set(
        [...programMap[prog1]].filter((x) => programMap[prog2].has(x) && programMap[prog3].has(x))
      );
      if (intersection.size > 0) {
        crossProgram.push({
          programs: [prog1, prog2, prog3],
          organizations: Array.from(intersection),
          count: intersection.size,
        });
      }
    });

    // All four programs
    const allFour = new Set(
      [...programMap["GSoC"]].filter(
        (x) => programMap["LFX"].has(x) && programMap["SoB"].has(x) && programMap["ESoC"].has(x)
      )
    );
    if (allFour.size > 0) {
      crossProgram.push({
        programs: ["GSoC", "LFX", "SoB", "ESoC"],
        organizations: Array.from(allFour),
        count: allFour.size,
      });
    }

    const crossProgramParticipation = crossProgram.sort((a, b) => b.count - a.count);

    // 4. Program participation by year
    const programParticipationByYear = Object.entries(yearData)
      .map(([y, programs]) => ({
        year: parseInt(y),
        programs,
      }))
      .sort((a, b) => b.year - a.year);

    // 5. Most active organizations
    const mostActiveOrganizations = orgActivity.sort((a, b) => b.years - a.years).slice(0, 20);

    // Build response - ensure all fields are arrays/objects even if empty
    const stats = {
      popularTechnologies: popularTechnologies || [],
      technologyGrowth: technologyGrowth || null,
      crossProgramParticipation: crossProgramParticipation || [],
      programParticipationByYear: programParticipationByYear || [],
      mostActiveOrganizations: mostActiveOrganizations || [],
    };

    // Cache the result
    setCache(cacheKey, stats);

    res.json(stats);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching statistics:", error);
    res.status(500).json({ error: "Failed to fetch statistics", message: errorMessage });
  }
});

// GET user count from Supabase auth
router.get("/users/count", async (req: Request, res: Response) => {
  try {
    const cacheKey = "user_count";
    const cached = getCached<{ count: number }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    let count = 0;

    // Try to get count from Supabase auth users
    if (supabaseAdmin) {
      try {
        // Supabase Admin API lists users with pagination
        // We'll paginate through all users to get accurate count
        const perPage = USER_COUNT_PER_PAGE; // Explicit perPage parameter (configurable via env)
        let totalCount = 0;
        let page = 1;
        let hasMore = true;
        let totalPages: number | null = null;
        let responseTotalCount: number | null = null;

        while (hasMore) {
          const { data, error } = await supabaseAdmin.auth.admin.listUsers({
            page,
            perPage,
          });

          if (error) {
            throw error;
          }

          if (data && data.users) {
            const usersInPage = data.users.length;
            totalCount += usersInPage;

            // Try to get total count from response metadata (first page)
            // Check data object for pagination info (count, total, etc.)
            // Supabase may include pagination metadata in the data object
            const paginationCount = (data as any).count ?? (data as any).total ?? null;

            if (
              paginationCount !== null &&
              paginationCount !== undefined &&
              responseTotalCount === null
            ) {
              responseTotalCount = Number(paginationCount);
              totalPages = Math.ceil(responseTotalCount / perPage);
              // Use the total count from API response
              count = responseTotalCount;
              // Continue looping through all pages to verify, or break early if desired
              hasMore = page < totalPages;
            } else if (responseTotalCount !== null && totalPages !== null) {
              // We already have the total count, just verify we're on the right page
              hasMore = page < totalPages;
            } else {
              // Fallback: check if we got fewer users than requested
              // This indicates we've reached the last page
              hasMore = usersInPage >= perPage;
            }

            // Note: Supabase JS client doesn't expose raw HTTP headers directly
            // If headers (x-total-count or Link) were available, we would check them here
            // For now, we rely on pagination metadata in the data object and fallback logic

            page++;
          } else {
            hasMore = false;
          }
        }

        // If we didn't get a total count from the API, use accumulated count
        if (responseTotalCount === null) {
          count = totalCount;
        }
      } catch (supabaseError) {
        console.warn("Supabase auth query failed, falling back to MongoDB:", supabaseError);
        // Fallback to MongoDB count (users synced from Supabase)
        count = await User.countDocuments();
      }
    } else {
      // If Supabase admin is not available, use MongoDB count
      count = await User.countDocuments();
    }

    const result = { count };
    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching user count:", error);
    res.status(500).json({ error: "Failed to fetch user count", message: errorMessage });
  }
});

// GET summary statistics for landing page
router.get("/summary", async (req: Request, res: Response) => {
  try {
    const cacheKey = "stats_summary";
    const cached = getCached<{
      organizationsCount: number;
      programsCount: number;
      contributorsCount: number;
    }>(cacheKey);

    if (cached) {
      return res.json(cached);
    }

    // 1. Get organizations count
    const organizationsCount = await Organization.countDocuments();

    // 2. Get contributors count (reusing the logic from /users/count)
    let contributorsCount = 0;
    if (supabaseAdmin) {
      try {
        // Simple count for summary (might be slightly inaccurate but fast)
        const { data, error } = await supabaseAdmin.auth.admin.listUsers({
          page: 1,
          perPage: 1,
        });
        if (error) throw error;
        // Supabase listUsers returns count in data object if supported
        contributorsCount =
          (data as any).total ?? (data as any).count ?? (await User.countDocuments());
      } catch (err) {
        contributorsCount = await User.countDocuments();
      }
    } else {
      contributorsCount = await User.countDocuments();
    }

    const result = {
      organizationsCount,
      contributorsCount,
    };

    setCache(cacheKey, result);
    res.json(result);
  } catch (error: unknown) {
    console.error("Error fetching summary stats:", error);
    res.status(500).json({ error: "Failed to fetch summary stats" });
  }
});

export default router;
