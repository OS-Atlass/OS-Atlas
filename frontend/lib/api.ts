// API client for backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export interface Organization {
  _id: string;
  name: string;
  slug: string;
  url: string;
  image_url?: string;
  image_background_color?: string;
  description: string;
  category: string;
  topics: string[];
  technologies: string[];
  participation: Array<{
    program: "GSoC" | "LFX" | "SoB" | "ESoC";
    years: number[];
    yearData?: Record<
      number,
      {
        projects_url: string;
        num_projects: number;
        projects: Array<{
          title: string;
          short_description?: string;
          description?: string;
          student_name?: string;
          code_url?: string;
          proposal_id?: string;
          project_url?: string;
        }>;
      }
    >;
  }>;
  irc_channel?: string;
  contact_email?: string;
  mailing_list?: string;
  twitter_url?: string;
  blog_url?: string;
  facebook_url?: string;
  ideas_url?: string;
  guide_url?: string;
  github_url?: string;
}

export interface OrganizationsResponse {
  organizations: Organization[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  filters: {
    programs: string[];
    years: number[];
    categories: string[];
    technologies: string[];
    topics: string[];
  };
}

export interface FilterOptions {
  programs: string[];
  years: number[];
  categories: string[];
  technologies: string[];
  topics: string[];
}

export async function fetchOrganizations(params: {
  search?: string;
  program?: string | string[];
  year?: number | number[];
  category?: string | string[];
  technology?: string | string[];
  topic?: string | string[];
  page?: number;
  limit?: number;
}): Promise<OrganizationsResponse> {
  const queryParams = new URLSearchParams();

  if (params.search && params.search.trim()) {
    // Send search term as-is (backend will handle case-insensitive matching)
    queryParams.append("search", params.search.trim());
  }
  if (params.program) {
    const programs = Array.isArray(params.program)
      ? params.program
      : [params.program];
    programs.forEach((p) => queryParams.append("program", p));
  }
  if (params.year) {
    const years = Array.isArray(params.year)
      ? params.year
      : [params.year];
    years.forEach((y) => queryParams.append("year", y.toString()));
  }
  if (params.category) {
    const categories = Array.isArray(params.category)
      ? params.category
      : [params.category];
    categories.forEach((c) => queryParams.append("category", c));
  }
  if (params.technology) {
    const technologies = Array.isArray(params.technology)
      ? params.technology
      : [params.technology];
    technologies.forEach((t) => queryParams.append("technology", t));
  }
  if (params.topic) {
    const topics = Array.isArray(params.topic)
      ? params.topic
      : [params.topic];
    topics.forEach((t) => queryParams.append("topic", t));
  }
  if (params.page) queryParams.append("page", params.page.toString());
  if (params.limit) queryParams.append("limit", params.limit.toString());

  const response = await fetch(
    `${API_BASE_URL}/api/organizations?${queryParams.toString()}`,
    {
      cache: "default", // Use browser cache
      headers: {
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate, br",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch organizations");
  }

  return response.json();
}

export async function fetchFilterOptions(): Promise<FilterOptions> {
  const response = await fetch(`${API_BASE_URL}/api/organizations/filters/options`);

  if (!response.ok) {
    throw new Error("Failed to fetch filter options");
  }

  return response.json();
}

export async function fetchOrganizationBySlug(
  slug: string
): Promise<Organization> {
  const response = await fetch(`${API_BASE_URL}/api/organizations/${slug}`);

  if (!response.ok) {
    throw new Error("Failed to fetch organization");
  }

  return response.json();
}

