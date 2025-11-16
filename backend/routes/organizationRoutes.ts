import express, { Request, Response } from "express";
import Organization from "../models/Organization.js";

const router = express.Router();

// Cache for filter options (they rarely change)
let filterOptionsCache: {
  data: any;
  timestamp: number;
} | null = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Cache for full organization list (when no filters)
let organizationsCache: {
  data: any;
  timestamp: number;
} | null = null;
const ORGS_CACHE_TTL = 2 * 60 * 1000; // 2 minutes

// Helper function to get filter options using aggregation (much faster)
async function getFilterOptions() {
  // Return cached data if available and fresh
  if (filterOptionsCache && Date.now() - filterOptionsCache.timestamp < CACHE_TTL) {
    return filterOptionsCache.data;
  }

  // Use MongoDB aggregation for efficient filtering
  const [
    programsResult,
    yearsResult,
    categoriesResult,
    technologiesResult,
    topicsResult,
    contributionTypesResult,
    difficultiesResult,
    eligibilityResult,
    communicationChannelsResult,
  ] = await Promise.all([
    // Get unique programs
    Organization.distinct("participation.program"),
    // Get unique years
    Organization.aggregate([
      { $unwind: "$participation" },
      { $unwind: "$participation.years" },
      { $group: { _id: "$participation.years" } },
      { $sort: { _id: -1 } },
      { $project: { _id: 0, year: "$_id" } },
    ]),
    // Get unique categories
    Organization.distinct("category", { category: { $ne: null } }),
    // Get unique technologies
    Organization.aggregate([
      { $unwind: "$technologies" },
      { $group: { _id: "$technologies" } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, technology: "$_id" } },
    ]),
    // Get unique topics
    Organization.aggregate([
      { $unwind: "$topics" },
      { $group: { _id: "$topics" } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, topic: "$_id" } },
    ]),
    // Get unique contribution types
    Organization.aggregate([
      { $unwind: "$contribution_types" },
      { $group: { _id: "$contribution_types" } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, type: "$_id" } },
    ]),
    // Get unique difficulties
    Organization.distinct("project_scope.difficulty", {
      "project_scope.difficulty": { $ne: null },
    }),
    // Get unique eligibility options
    Organization.aggregate([
      { $unwind: "$eligibility" },
      { $group: { _id: "$eligibility" } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, option: "$_id" } },
    ]),
    // Get unique communication channels
    Organization.aggregate([
      { $unwind: "$communication_channels" },
      { $group: { _id: "$communication_channels" } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, channel: "$_id" } },
    ]),
  ]);

  const filterOptions = {
    programs: programsResult.sort(),
    years: yearsResult.map((r: any) => r.year).sort((a: number, b: number) => b - a),
    categories: categoriesResult.sort(),
    technologies: technologiesResult.map((r: any) => r.technology).sort(),
    topics: topicsResult.map((r: any) => r.topic).sort(),
    contribution_types: contributionTypesResult.map((r: any) => r.type).sort(),
    difficulties: difficultiesResult.sort(),
    eligibility: eligibilityResult.map((r: any) => r.option).sort(),
    communication_channels: communicationChannelsResult.map((r: any) => r.channel).sort(),
  };

  // Cache the result
  filterOptionsCache = {
    data: filterOptions,
    timestamp: Date.now(),
  };

  return filterOptions;
}

// GET all organizations with filtering and search
router.get("/", async (req: Request, res: Response) => {
  try {
    const {
      search,
      program,
      year,
      category,
      technology,
      topic,
      contribution_type,
      difficulty,
      eligibility,
      communication_channel,
      min_score,
      page = "1",
      limit = "50",
    } = req.query;

    // Build query
    const query: any = {};

    // Search query (name, description, topics, technologies)
    // Case-insensitive search - convert to lowercase for better matching
    const searchTerm = Array.isArray(search) ? search[0] : search;
    const searchString = typeof searchTerm === "string" ? searchTerm.trim().toLowerCase() : "";
    if (searchString) {
      // Use case-insensitive regex search
      query.$or = [
        { name: { $regex: searchString, $options: "i" } },
        { description: { $regex: searchString, $options: "i" } },
        { topics: { $regex: searchString, $options: "i" } },
        { technologies: { $regex: searchString, $options: "i" } },
      ];
    }

    // Filter by program
    if (program) {
      const programs = Array.isArray(program) ? program : [program];
      query["participation.program"] = { $in: programs };
    }

    // Filter by year
    if (year) {
      const years = Array.isArray(year)
        ? year.map((y) => parseInt(y as string))
        : [parseInt(year as string)];
      query["participation.years"] = { $in: years };
    }

    // Filter by category
    if (category) {
      const categories = Array.isArray(category) ? category : [category];
      query.category = { $in: categories };
    }

    // Filter by technology
    if (technology) {
      const technologies = Array.isArray(technology) ? technology : [technology];
      query.technologies = { $in: technologies };
    }

    // Filter by topic
    if (topic) {
      const topics = Array.isArray(topic) ? topic : [topic];
      query.topics = { $in: topics };
    }

    // Filter by contribution type
    if (contribution_type) {
      const types = Array.isArray(contribution_type) ? contribution_type : [contribution_type];
      query.contribution_types = { $in: types };
    }

    // Filter by difficulty
    if (difficulty) {
      const difficulties = Array.isArray(difficulty) ? difficulty : [difficulty];
      query["project_scope.difficulty"] = { $in: difficulties };
    }

    // Filter by eligibility
    if (eligibility) {
      const eligibilities = Array.isArray(eligibility) ? eligibility : [eligibility];
      query.eligibility = { $in: eligibilities };
    }

    // Filter by communication channel
    if (communication_channel) {
      const channels = Array.isArray(communication_channel)
        ? communication_channel
        : [communication_channel];
      query.communication_channels = { $in: channels };
    }

    // Filter by minimum beginner-friendly score
    if (min_score) {
      const minScore = parseInt(min_score as string);
      if (!isNaN(minScore)) {
        query["community_health.beginner_friendly_score"] = { $gte: minScore };
      }
    }

    // Pagination
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Check if this is a simple "all organizations" query (no filters)
    // Only cache if there are NO filters at all (including search)
    const hasNoFilters = !searchString && !program && !year && !category && !technology && !topic;
    const isFirstPage = pageNum === 1;

    // Use cache ONLY for completely unfiltered first page requests
    // NEVER cache search queries or filtered queries - always bypass cache for searches
    if (hasNoFilters && isFirstPage && limitNum >= 500) {
      if (organizationsCache && Date.now() - organizationsCache.timestamp < ORGS_CACHE_TTL) {
        res.setHeader("Cache-Control", "public, max-age=120"); // Cache for 2 minutes
        return res.json(organizationsCache.data);
      }
    }

    // Clear cache if search is present to ensure fresh results
    if (searchString) {
      organizationsCache = null;
    }

    // Execute query and get filter options in parallel
    // Exclude yearData to reduce payload size (only include if specifically needed)
    const [organizationsRaw, total, filterOptions] = await Promise.all([
      Organization.find(query)
        .sort({ name: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
        .select(
          "name slug url image_url image_background_color description category topics technologies participation.program participation.years irc_channel contact_email mailing_list twitter_url blog_url facebook_url ideas_url guide_url github_url"
        ),
      Organization.countDocuments(query),
      getFilterOptions(),
    ]);

    // Remove yearData from participation to reduce payload size
    const organizations = organizationsRaw.map((doc: any) => {
      if (doc.participation) {
        doc.participation = doc.participation.map((p: any) => ({
          program: p.program,
          years: p.years,
        }));
      }
      return doc;
    });

    const responseData = {
      organizations,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
      filters: filterOptions,
    };

    // Cache the response if it's an unfiltered first page request
    if (hasNoFilters && isFirstPage && limitNum >= 500) {
      organizationsCache = {
        data: responseData,
        timestamp: Date.now(),
      };
    }

    // Set cache headers for better performance
    res.setHeader("Cache-Control", "public, max-age=120"); // Cache for 2 minutes

    res.json(responseData);
  } catch (error: any) {
    console.error("Error fetching organizations:", error);
    res.status(500).json({ error: "Failed to fetch organizations" });
  }
});

// GET single organization by slug
router.get("/:slug", async (req: Request, res: Response) => {
  try {
    const organization = await Organization.findOne({
      slug: req.params.slug,
    }).lean();

    if (!organization) {
      return res.status(404).json({ error: "Organization not found" });
    }

    res.json(organization);
  } catch (error: any) {
    console.error("Error fetching organization:", error);
    res.status(500).json({ error: "Failed to fetch organization" });
  }
});

// GET filter options (for populating filter dropdowns)
router.get("/filters/options", async (req: Request, res: Response) => {
  try {
    const filterOptions = await getFilterOptions();
    res.json(filterOptions);
  } catch (error: any) {
    console.error("Error fetching filter options:", error);
    res.status(500).json({ error: "Failed to fetch filter options" });
  }
});

// POST compare multiple organizations
router.post("/compare", async (req: Request, res: Response) => {
  try {
    const { slugs } = req.body;

    if (!slugs || !Array.isArray(slugs) || slugs.length === 0) {
      return res.status(400).json({ error: "slugs array is required" });
    }

    if (slugs.length > 5) {
      return res.status(400).json({ error: "Maximum 5 organizations can be compared at once" });
    }

    // Fetch all organizations
    const organizations = await Organization.find({
      slug: { $in: slugs },
    }).lean();

    if (organizations.length === 0) {
      return res.status(404).json({ error: "No organizations found" });
    }

    // Return in the same order as requested
    const orderedOrgs = slugs
      .map((slug) => organizations.find((org) => org.slug === slug))
      .filter(Boolean);

    res.json({ organizations: orderedOrgs, count: orderedOrgs.length });
  } catch (error: any) {
    console.error("Error comparing organizations:", error);
    res.status(500).json({ error: "Failed to compare organizations", message: error.message });
  }
});

export default router;
