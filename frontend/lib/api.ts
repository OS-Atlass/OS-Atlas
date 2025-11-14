// API client for backend

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

export interface Organization {
  _id: string
  name: string
  slug: string
  url: string
  image_url?: string
  image_background_color?: string
  description: string
  category: string
  topics: string[]
  technologies: string[]
  participation: Array<{
    program: "GSoC" | "LFX" | "SoB" | "ESoC"
    years: number[]
    yearData?: Record<
      number,
      {
        projects_url: string
        num_projects: number
        projects: Array<{
          title: string
          short_description?: string
          description?: string
          student_name?: string
          code_url?: string
          proposal_id?: string
          project_url?: string
        }>
      }
    >
  }>
  irc_channel?: string
  contact_email?: string
  mailing_list?: string
  twitter_url?: string
  blog_url?: string
  facebook_url?: string
  ideas_url?: string
  guide_url?: string
  github_url?: string

  // Advanced features
  contribution_types?: string[]
  project_scope?: {
    sizes?: string[]
    difficulty?: string
  }
  mentor_profile?: {
    timezone?: string
    availability?: string[]
    languages?: string[]
  }
  stipend?: {
    min?: number
    max?: number
    currency?: string
  }
  eligibility?: string[]
  communication_channels?: string[]
  onboarding_tags?: string[]
  community_health?: {
    avg_response_time_days?: number
    last_commit_date?: string
    last_pr_merged_date?: string
    open_issues_count?: number
    closed_issues_last_30_days?: number
    contributors_count?: number
    beginner_friendly_score?: number // 1-5 rating
    response_time_score?: number // 1-100 rating
    activity_score?: number // 1-100 rating
    good_first_issues_count?: number
    has_contributing_guide?: boolean
    has_code_of_conduct?: boolean
    last_updated?: string
  }
}

export interface OrganizationsResponse {
  organizations: Organization[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
  filters: {
    programs: string[]
    years: number[]
    categories: string[]
    technologies: string[]
    topics: string[]
    contribution_types: string[]
    difficulties: string[]
    eligibility: string[]
    communication_channels: string[]
  }
}

export interface FilterOptions {
  programs: string[]
  years: number[]
  categories: string[]
  technologies: string[]
  topics: string[]
  contribution_types: string[]
  difficulties: string[]
  eligibility: string[]
  communication_channels: string[]
}

export async function fetchOrganizations(params: {
  search?: string
  program?: string | string[]
  year?: number | number[]
  category?: string | string[]
  technology?: string | string[]
  topic?: string | string[]
  contribution_type?: string | string[]
  difficulty?: string | string[]
  eligibility?: string | string[]
  communication_channel?: string | string[]
  min_score?: number
  page?: number
  limit?: number
}): Promise<OrganizationsResponse> {
  const queryParams = new URLSearchParams()

  if (params.search && params.search.trim()) {
    // Send search term as-is (backend will handle case-insensitive matching)
    queryParams.append("search", params.search.trim())
  }
  if (params.program) {
    const programs = Array.isArray(params.program)
      ? params.program
      : [params.program]
    programs.forEach((p) => queryParams.append("program", p))
  }
  if (params.year) {
    const years = Array.isArray(params.year) ? params.year : [params.year]
    years.forEach((y) => queryParams.append("year", y.toString()))
  }
  if (params.category) {
    const categories = Array.isArray(params.category)
      ? params.category
      : [params.category]
    categories.forEach((c) => queryParams.append("category", c))
  }
  if (params.technology) {
    const technologies = Array.isArray(params.technology)
      ? params.technology
      : [params.technology]
    technologies.forEach((t) => queryParams.append("technology", t))
  }
  if (params.topic) {
    const topics = Array.isArray(params.topic) ? params.topic : [params.topic]
    topics.forEach((t) => queryParams.append("topic", t))
  }
  if (params.contribution_type) {
    const types = Array.isArray(params.contribution_type)
      ? params.contribution_type
      : [params.contribution_type]
    types.forEach((t) => queryParams.append("contribution_type", t))
  }
  if (params.difficulty) {
    const difficulties = Array.isArray(params.difficulty)
      ? params.difficulty
      : [params.difficulty]
    difficulties.forEach((d) => queryParams.append("difficulty", d))
  }
  if (params.eligibility) {
    const eligibilities = Array.isArray(params.eligibility)
      ? params.eligibility
      : [params.eligibility]
    eligibilities.forEach((e) => queryParams.append("eligibility", e))
  }
  if (params.communication_channel) {
    const channels = Array.isArray(params.communication_channel)
      ? params.communication_channel
      : [params.communication_channel]
    channels.forEach((c) => queryParams.append("communication_channel", c))
  }
  if (params.min_score) {
    queryParams.append("min_score", params.min_score.toString())
  }
  if (params.page) queryParams.append("page", params.page.toString())
  if (params.limit) queryParams.append("limit", params.limit.toString())

  // Add timeout and retry logic
  const fetchWithRetry = async (retries = 2): Promise<Response> => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/organizations?${queryParams.toString()}`,
        {
          cache: "default",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
            "Accept-Encoding": "gzip, deflate, br",
          },
        }
      )
      clearTimeout(timeoutId)
      return response
    } catch (error) {
      clearTimeout(timeoutId)

      // If it's an abort (timeout) or network error and we have retries left
      const errorName = error instanceof Error ? error.name : String(error)
      const errorMessage =
        error instanceof Error ? error.message : String(error)
      if (
        (errorName === "AbortError" || errorMessage === "Failed to fetch") &&
        retries > 0
      ) {
        console.warn(`Fetch failed, retrying... (${retries} retries left)`)
        await new Promise((resolve) => setTimeout(resolve, 1000)) // Wait 1 second before retry
        return fetchWithRetry(retries - 1)
      }

      // Provide more specific error messages
      if (errorName === "AbortError") {
        throw new Error(
          "Request timeout: Backend server is not responding. Please check if the server is running."
        )
      }
      if (errorMessage === "Failed to fetch") {
        throw new Error(
          "Network error: Unable to connect to backend server. Please check if the server is running at " +
            API_BASE_URL
        )
      }
      throw error instanceof Error ? error : new Error(String(error))
    }
  }

  const response = await fetchWithRetry()

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error")
    throw new Error(
      `Failed to fetch organizations: ${response.status} ${response.statusText} - ${errorText}`
    )
  }

  return response.json()
}

export async function fetchFilterOptions(): Promise<FilterOptions> {
  const response = await fetch(
    `${API_BASE_URL}/api/organizations/filters/options`
  )

  if (!response.ok) {
    throw new Error("Failed to fetch filter options")
  }

  return response.json()
}

export async function fetchOrganizationBySlug(
  slug: string
): Promise<Organization> {
  const response = await fetch(`${API_BASE_URL}/api/organizations/${slug}`)

  if (!response.ok) {
    throw new Error("Failed to fetch organization")
  }

  return response.json()
}

// Timeline API interfaces and functions
export interface Phase {
  name: string
  start_date: string
  end_date: string
  description?: string
}

export interface ProgramTimeline {
  _id: string
  program: "GSoC" | "LFX" | "SoB" | "ESoC"
  year: number
  phases: Phase[]
  application_url?: string
  official_url?: string
  is_active: boolean
}

export interface TimelinesResponse {
  timelines: ProgramTimeline[]
}

export interface ActiveProgramsResponse {
  activePrograms: ProgramTimeline[]
}

export interface UpcomingDeadlinesResponse {
  upcomingDeadlines: Array<{
    program: string
    year: number
    phase: {
      name: string
      end_date: string
      description?: string
    }
    days_remaining: number
  }>
}

export async function fetchTimelines(params?: {
  year?: number
  program?: "GSoC" | "LFX" | "SoB" | "ESoC"
}): Promise<TimelinesResponse> {
  const queryParams = new URLSearchParams()
  if (params?.year) {
    queryParams.append("year", params.year.toString())
  }
  if (params?.program) {
    queryParams.append("program", params.program)
  }

  const url = `${API_BASE_URL}/api/timeline${queryParams.toString() ? `?${queryParams.toString()}` : ""}`
  console.log("Fetching timelines from:", url)

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error")
    console.error("Failed to fetch timelines:", response.status, errorText)
    throw new Error(`Failed to fetch timelines: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()
  console.log("Timelines response:", data)
  return data
}

export async function fetchActivePrograms(): Promise<ActiveProgramsResponse> {
  const response = await fetch(`${API_BASE_URL}/api/timeline/active`)

  if (!response.ok) {
    throw new Error("Failed to fetch active programs")
  }

  return response.json()
}

export async function fetchUpcomingDeadlines(): Promise<UpcomingDeadlinesResponse> {
  const response = await fetch(`${API_BASE_URL}/api/timeline/upcoming`)

  if (!response.ok) {
    throw new Error("Failed to fetch upcoming deadlines")
  }

  return response.json()
}
