// API client for backend

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000"

/**
 * Custom error class for authentication/authorization errors
 * Includes status code for structured error handling
 */
export class AuthError extends Error {
  status: number
  statusCode: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "AuthError"
    this.status = status
    this.statusCode = status
  }
}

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
  signal?: AbortSignal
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
    // Use external signal if provided, otherwise create timeout controller
    let signal: AbortSignal
    let timeoutId: NodeJS.Timeout | null = null
    const isExternalSignal = !!params.signal

    if (params.signal) {
      // Use external signal directly (caller is responsible for aborting)
      signal = params.signal
    } else {
      // Create timeout controller for automatic timeout
      // Increased timeout to 30 seconds for program switches and large queries
      const timeoutController = new AbortController()
      timeoutId = setTimeout(() => timeoutController.abort(), 30000) // 30 second timeout
      signal = timeoutController.signal
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/organizations?${queryParams.toString()}`,
        {
          cache: "default",
          signal,
          headers: {
            Accept: "application/json",
            "Accept-Encoding": "gzip, deflate, br",
          },
        }
      )
      if (timeoutId) clearTimeout(timeoutId)
      return response
    } catch (error) {
      if (timeoutId) clearTimeout(timeoutId)

      // Check if signal was aborted (user cancelled or timeout)
      const isAborted =
        signal.aborted ||
        (error instanceof Error && error.name === "AbortError")

      // If aborted by external signal (user switching programs), don't retry
      if (isAborted && isExternalSignal) {
        throw new Error("Request was cancelled")
      }

      // If it's an abort (timeout) or network error and we have retries left
      const errorName = error instanceof Error ? error.name : String(error)
      const errorMessage =
        error instanceof Error ? error.message : String(error)

      // Only retry if not aborted and we have retries left
      if (
        !isAborted &&
        (errorName === "AbortError" || errorMessage === "Failed to fetch") &&
        retries > 0
      ) {
        console.warn(`Fetch failed, retrying... (${retries} retries left)`)
        // Check if signal is still valid before retrying
        if (signal.aborted) {
          throw new Error("Request was cancelled")
        }
        await new Promise((resolve) => setTimeout(resolve, 1000)) // Wait 1 second before retry
        // Pass the signal to the retry (if it's external, it should still be valid)
        return fetchWithRetry(retries - 1)
      }

      // Provide more specific error messages
      if (isAborted && !isExternalSignal) {
        // Timeout (not user cancellation)
        throw new Error(
          "Request timeout: Backend server is not responding. Please check if the server is running."
        )
      }
      if (isAborted && isExternalSignal) {
        // User cancellation (switching programs)
        throw new Error("Request was cancelled")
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
      `Failed to fetch organizations: ${response.status} ${response.statusText} - ${errorText} `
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

export async function fetchOrganizationNameById(
  id: string
): Promise<{ name: string }> {
  const response = await fetch(`${API_BASE_URL}/api/organizations/id/${id}`)

  if (!response.ok) {
    throw new Error("Failed to fetch organization name")
  }

  return response.json()
}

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

  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error")
      console.error("Failed to fetch timelines:", response.status, errorText)
      throw new Error(
        `Failed to fetch timelines: ${response.status} ${response.statusText} `
      )
    }

    const data = await response.json()
    console.log("Timelines response:", data)
    return data
  } catch (error) {
    // Handle network errors (backend down, CORS, etc.)
    if (error instanceof TypeError && error.message === "Failed to fetch") {
      console.warn(
        "Network error: Backend may not be running or unreachable:",
        url
      )
      // Return empty response to prevent component errors
      return { timelines: [] }
    }
    // Re-throw other errors
    throw error
  }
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

export interface StatisticsResponse {
  popularTechnologies: Array<{ technology: string; count: number }>
  technologyGrowth: Array<{ year: number; count: number }> | null
  crossProgramParticipation: Array<{
    programs: string[]
    organizations: string[]
    count: number
  }>
  programParticipationByYear: Array<{
    year: number
    programs: {
      GSoC: number
      LFX: number
      SoB: number
      ESoC: number
    }
  }>
  mostActiveOrganizations: Array<{
    name: string
    slug: string
    years: number
    programs: string[]
  }>
}

export async function fetchStatistics(params?: {
  program?: string
  year?: number
  technology?: string
  limit?: number
}): Promise<StatisticsResponse> {
  const queryParams = new URLSearchParams()
  if (params?.program) {
    queryParams.append("program", params.program)
  }
  if (params?.year) {
    queryParams.append("year", params.year.toString())
  }
  if (params?.technology) {
    queryParams.append("technology", params.technology)
  }
  if (params?.limit) {
    queryParams.append("limit", params.limit.toString())
  }

  const url = `${API_BASE_URL}/api/statistics${queryParams.toString() ? `?${queryParams.toString()}` : ""}`

  try {
    const response = await fetch(url)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage =
        errorData.message ||
        errorData.error ||
        `HTTP ${response.status}: ${response.statusText} `
      throw new Error(`Failed to fetch statistics: ${errorMessage} `)
    }

    return response.json()
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }
    throw new Error(
      "Failed to fetch statistics: Network error or invalid response"
    )
  }
}

// User count API
export interface UserCountResponse {
  count: number
}

export async function fetchUserCount(): Promise<UserCountResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/statistics/users/count`, {
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      throw new Error("Failed to fetch user count")
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.warn("Failed to fetch user count:", error)
    throw error
  }
}

// Email Alerts API
export interface EmailAlert {
  _id: string
  email?: string
  alertType: "program_announcement" | "new_mentorship" | "application_reminder"
  program?: "GSoC" | "LFX" | "SoB" | "ESoC"
  technology?: string
  year?: number
  reminderDaysBefore?: number
  isActive: boolean
}

export async function fetchEmailAlerts(
  token: string
): Promise<{ alerts: EmailAlert[] }> {
  const response = await fetch(`${API_BASE_URL}/api/email-alerts`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  })

  if (!response.ok) {
    throw new Error("Failed to fetch email alerts")
  }

  return response.json()
}

export async function createEmailAlert(
  token: string,
  alert: {
    alertType:
      | "program_announcement"
      | "new_mentorship"
      | "application_reminder"
    program?: "GSoC" | "LFX" | "SoB" | "ESoC"
    technology?: string
    year?: number
    reminderDaysBefore?: number
    email?: string
  }
): Promise<{ alert: EmailAlert }> {
  const response = await fetch(`${API_BASE_URL}/api/email-alerts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(alert),
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to create alert" }))
    throw new Error(error.error || "Failed to create email alert")
  }

  return response.json()
}

export async function deleteEmailAlert(
  token: string,
  alertId: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/email-alerts/${alertId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw new Error("Failed to delete email alert")
  }
}

// Showcase Projects API
export interface ShowcaseProject {
  _id: string
  projectName: string
  studentName: string
  studentEmail?: string
  organization: string
  organizationName: string
  program: "GSoC" | "LFX" | "SoB" | "ESoC"
  year: number
  description: string
  proposalUrl?: string
  projectUrl?: string
  codeUrl?: string
  tags?: string[]
  status: "draft" | "pending" | "approved" | "rejected" | "changes_requested"
  reviewNotes?: string
  revisionCount?: number
  submittedBy?: {
    _id: string
    username: string
    avatar: string
  }
  createdAt: string
}

export async function fetchShowcaseProjects(params?: {
  program?: string
  year?: number
  organization?: string
  limit?: number
  token?: string
}): Promise<{ projects: ShowcaseProject[]; pendingCount?: number }> {
  const queryParams = new URLSearchParams()
  if (params?.program) queryParams.append("program", params.program)
  if (params?.year) queryParams.append("year", params.year.toString())
  if (params?.organization)
    queryParams.append("organization", params.organization)
  if (params?.limit) queryParams.append("limit", params.limit.toString())

  const url = `${API_BASE_URL}/api/showcase${queryParams.toString() ? `?${queryParams.toString()}` : ""}`

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  }

  if (params?.token) {
    headers.Authorization = `Bearer ${params.token}`
  }

  const response = await fetch(url, { headers })

  if (!response.ok) {
    throw new Error("Failed to fetch showcase projects")
  }

  return response.json()
}

export async function submitShowcaseProject(
  token: string,
  project: {
    projectName: string
    studentName: string
    studentEmail?: string
    organization: string
    organizationName: string
    program: "GSoC" | "LFX" | "SoB" | "ESoC"
    year: number
    description: string
    proposalUrl?: string
    projectUrl?: string
    codeUrl?: string
    tags?: string[]
  }
): Promise<{ project: ShowcaseProject; message: string }> {
  if (!token) {
    throw new Error("No authentication token provided")
  }

  const response = await fetch(`${API_BASE_URL}/api/showcase`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(project),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error")
    let errorData
    try {
      errorData = JSON.parse(errorText)
    } catch {
      errorData = { error: errorText || "Failed to submit project" }
    }

    if (response.status === 401) {
      throw new Error("Authentication failed. Please log in again.")
    }

    // Provide detailed error message for 400 errors
    if (response.status === 400 && errorData.details) {
      const missingFields = Object.entries(errorData.details)
        .filter(([, missing]) => missing)
        .map(([field]) => field)
      throw new Error(`Missing required fields: ${missingFields.join(", ")} `)
    }

    throw new Error(
      errorData.error ||
        errorData.message ||
        "Failed to submit showcase project"
    )
  }

  return response.json()
}

export interface CommunitySuggestion {
  _id: string
  organization: string
  organizationName: string
  suggestionType:
    | "add_technology"
    | "add_mentor_link"
    | "add_community_chat"
    | "update_description"
    | "add_other"
  field?: string
  currentValue?: string
  suggestedValue: string
  additionalInfo?: string
  links?: Array<{ url: string; label: string }>
  status: "pending" | "approved" | "rejected"
  submittedBy?: {
    _id: string
    username: string
    avatar: string
  }
  createdAt: string
}

export async function fetchOrganizationSuggestions(
  organizationSlug: string
): Promise<{ suggestions: CommunitySuggestion[] }> {
  const response = await fetch(
    `${API_BASE_URL}/api/community-suggestions/organization/${organizationSlug}`
  )

  if (!response.ok) {
    throw new Error("Failed to fetch suggestions")
  }

  return response.json()
}

export async function submitCommunitySuggestion(
  token: string,
  suggestion: {
    organization: string
    organizationName: string
    suggestionType:
      | "add_technology"
      | "add_mentor_link"
      | "add_community_chat"
      | "update_description"
      | "add_other"
    field?: string
    currentValue?: string
    suggestedValue: string
    additionalInfo?: string
    links?: Array<{ url: string; label: string }>
  }
): Promise<{ suggestion: CommunitySuggestion; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/community-suggestions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(suggestion),
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to submit suggestion" }))
    throw new Error(error.error || "Failed to submit suggestion")
  }

  return response.json()
}

export async function updateShowcaseProject(
  token: string,
  projectId: string,
  updates: Partial<ShowcaseProject>
): Promise<{ project: ShowcaseProject; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/showcase/${projectId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(updates),
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to update project" }))
    throw new Error(error.error || "Failed to update showcase project")
  }

  return response.json()
}

export async function updateShowcaseStatus(
  token: string,
  projectId: string,
  status: "approved" | "rejected" | "changes_requested",
  reviewNotes?: string
): Promise<{ project: ShowcaseProject; message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/showcase/${projectId}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status, reviewNotes }),
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to update project status" }))
    throw new Error(error.error || "Failed to update project status")
  }

  return response.json()
}

export async function fetchAdminShowcaseProjects(
  token: string
): Promise<{ projects: ShowcaseProject[] }> {
  const response = await fetch(`${API_BASE_URL}/api/showcase/admin/pending`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 || response.status === 403) {
      throw new AuthError(
        error.message || "Authentication failed",
        response.status
      )
    }
    throw new Error(error.message || "Failed to fetch pending projects")
  }

  return response.json()
}

// Analytics API
interface AnalyticsError {
  message?: string
  error?: string
  [key: string]: unknown
}

export interface GitHubPR {
  id: number
  number: number
  title: string
  state: string
  url: string
  createdAt: string
  updatedAt: string
  mergedAt: string | null
  repository: {
    fullName: string
    name: string
    url: string
  }
  author: {
    login: string
    avatarUrl: string
  }
}

export interface GitHubIssue {
  id: number
  number: number
  title: string
  state: string
  url: string
  createdAt: string
  updatedAt: string
  closedAt: string | null
  repository: {
    fullName: string
    name: string
    url: string
  }
  author: {
    login: string
    avatarUrl: string
  }
  assignees?: Array<{
    login: string
    avatarUrl: string
  }>
  labels: Array<{
    name: string
    color: string
  }>
}

export interface PRsResponse {
  prs: GitHubPR[]
  total: number
}

export interface IssuesResponse {
  issues: GitHubIssue[]
  total: number
}

// Program-specific analytics types
export interface ProgramPR {
  id: number
  orgName: string
  repoName: string
  title: string
  url: string
  number: number
  state: string
  createdAt: string
  updatedAt: string
  mergedAt?: string | null
}

export interface ProgramIssue {
  id: number
  orgName: string
  repoName: string
  title: string
  url: string
  number: number
  state: string
  createdAt: string
  updatedAt: string
}

export interface ProgramAnalyticsResponse {
  pr: {
    open: ProgramPR[]
    merged: ProgramPR[]
    closed: ProgramPR[]
  }
  issues: {
    open: ProgramIssue[]
    assignedOpen: ProgramIssue[]
    closed: ProgramIssue[]
  }
}

export async function fetchUserPRs(
  token: string,
  refresh: boolean = false
): Promise<PRsResponse> {
  try {
    const url = `${API_BASE_URL}/api/analytics/prs${refresh ? "?refresh=true" : ""}`
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      let errorData: AnalyticsError = {}
      try {
        errorData = await response.json()
      } catch {
        // If response is not JSON, use status text
        const errorMsg = `Failed to fetch pull requests: ${response.status} ${response.statusText} `
        console.error("Analytics API Error:", errorMsg)
        throw new Error(errorMsg)
      }

      const errorMessage =
        errorData.message ||
        errorData.error ||
        `Failed to fetch pull requests(${response.status})`
      console.error("Analytics API Error:", errorMessage, errorData)
      throw new Error(errorMessage)
    }

    return response.json()
  } catch (error) {
    // Re-throw if it's already an Error, otherwise wrap it
    if (error instanceof Error) {
      throw error
    }
    console.error("Unexpected error in fetchUserPRs:", error)
    throw new Error("Failed to fetch pull requests: Unexpected error")
  }
}

export async function fetchUserOpenedIssues(
  token: string,
  refresh: boolean = false
): Promise<IssuesResponse> {
  const url = `${API_BASE_URL}/api/analytics/issues/opened${refresh ? "?refresh=true" : ""}`
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    let errorData: AnalyticsError = {}
    try {
      errorData = await response.json()
    } catch {
      throw new Error(
        `Failed to fetch opened issues: ${response.status} ${response.statusText} `
      )
    }

    const errorMessage =
      errorData.message ||
      errorData.error ||
      `Failed to fetch opened issues(${response.status})`
    throw new Error(errorMessage)
  }

  return response.json()
}

export async function fetchUserAssignedIssues(
  token: string,
  refresh: boolean = false
): Promise<IssuesResponse> {
  const url = `${API_BASE_URL}/api/analytics/issues/assigned${refresh ? "?refresh=true" : ""}`
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    let errorData: AnalyticsError = {}
    try {
      errorData = await response.json()
    } catch {
      throw new Error(
        `Failed to fetch assigned issues: ${response.status} ${response.statusText} `
      )
    }

    const errorMessage =
      errorData.message ||
      errorData.error ||
      `Failed to fetch assigned issues(${response.status})`
    throw new Error(errorMessage)
  }

  return response.json()
}

// Program-specific analytics types (duplicate removed - see declarations at lines 958-979)
export interface ProgramAnalyticsResponse {
  pr: {
    open: ProgramPR[]
    merged: ProgramPR[]
    closed: ProgramPR[]
  }
  issues: {
    open: ProgramIssue[]
    closed: ProgramIssue[]
    assignedOpen: ProgramIssue[]
  }
}

export async function fetchProgramAnalytics(
  token: string,
  program: "GSoC" | "LFX" | "SoB" | "ESoC",
  refresh: boolean = false
): Promise<ProgramAnalyticsResponse> {
  try {
    // Fetch all PRs and issues
    const [prsResponse, openedIssuesResponse, assignedIssuesResponse] =
      await Promise.all([
        fetchUserPRs(token, refresh),
        fetchUserOpenedIssues(token, refresh),
        fetchUserAssignedIssues(token, refresh),
      ])

    // Fetch organizations for the selected program to filter repositories
    const orgsResponse = await fetchOrganizations({
      program,
      limit: 1000, // Get all organizations for the program
    })

    // Create a set of organization GitHub URLs/names for quick lookup
    const programOrgSet = new Set<string>()
    orgsResponse.organizations.forEach((org) => {
      if (org.github_url) {
        // Extract org name from GitHub URL (e.g., "https://github.com/orgname" -> "orgname")
        const match = org.github_url.match(/github\.com[/:]([^/]+)/i)
        if (match) {
          programOrgSet.add(match[1].toLowerCase())
        }
      }
    })

    // Helper function to check if a repository belongs to the program
    const belongsToProgram = (repoFullName: string): boolean => {
      if (!repoFullName) return false
      const [orgName] = repoFullName.split("/")
      return programOrgSet.has(orgName.toLowerCase())
    }

    // Helper function to extract org and repo names
    const extractNames = (repoFullName: string) => {
      const parts = repoFullName.split("/")
      return {
        orgName: parts[0] || "",
        repoName: parts[1] || "",
      }
    }

    // Filter and categorize PRs
    const programPRs = prsResponse.prs.filter((pr) =>
      belongsToProgram(pr.repository.fullName)
    )

    const openPRs: ProgramPR[] = []
    const mergedPRs: ProgramPR[] = []
    const closedPRs: ProgramPR[] = []

    programPRs.forEach((pr) => {
      const { orgName, repoName } = extractNames(pr.repository.fullName)
      const programPR: ProgramPR = {
        id: pr.id,
        url: pr.url,
        title: pr.title,
        number: pr.number,
        orgName,
        repoName,
        state: pr.state,
        createdAt: pr.createdAt,
        updatedAt: pr.updatedAt,
        mergedAt: pr.mergedAt || null,
      }

      // Categorize PRs: merged PRs have mergedAt, open PRs have state="open", closed PRs have state="closed" but no mergedAt
      if (pr.state === "open") {
        openPRs.push(programPR)
      } else if (pr.state === "closed") {
        if (pr.mergedAt) {
          mergedPRs.push(programPR)
        } else {
          closedPRs.push(programPR)
        }
      } else {
        // Fallback: if state is unknown, check mergedAt
        if (pr.mergedAt) {
          mergedPRs.push(programPR)
        } else {
          closedPRs.push(programPR)
        }
      }
    })

    // Filter and categorize opened issues
    const programOpenedIssues = openedIssuesResponse.issues.filter((issue) =>
      belongsToProgram(issue.repository.fullName)
    )

    const openIssues: ProgramIssue[] = []
    const closedIssues: ProgramIssue[] = []

    programOpenedIssues.forEach((issue) => {
      const { orgName, repoName } = extractNames(issue.repository.fullName)
      const programIssue: ProgramIssue = {
        id: issue.id,
        url: issue.url,
        title: issue.title,
        number: issue.number,
        orgName,
        repoName,
        state: issue.state,
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt,
      }

      if (issue.state === "open") {
        openIssues.push(programIssue)
      } else {
        closedIssues.push(programIssue)
      }
    })

    // Filter assigned issues
    const programAssignedIssues = assignedIssuesResponse.issues.filter(
      (issue) =>
        belongsToProgram(issue.repository.fullName) && issue.state === "open"
    )

    const assignedOpenIssues: ProgramIssue[] = programAssignedIssues.map(
      (issue) => {
        const { orgName, repoName } = extractNames(issue.repository.fullName)
        return {
          id: issue.id,
          url: issue.url,
          title: issue.title,
          number: issue.number,
          orgName,
          repoName,
          state: issue.state,
          createdAt: issue.createdAt,
          updatedAt: issue.updatedAt,
        }
      }
    )

    return {
      pr: {
        open: openPRs,
        merged: mergedPRs,
        closed: closedPRs,
      },
      issues: {
        open: openIssues,
        closed: closedIssues,
        assignedOpen: assignedOpenIssues,
      },
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }
    console.error("Unexpected error in fetchProgramAnalytics:", error)
    throw new Error("Failed to fetch program analytics: Unexpected error")
  }
}

// ==================== Admin API Functions ====================

export interface AdminStats {
  overview: {
    totalUsers: number
    totalSessions: number
    totalOrganizations: number
    totalWishlists: number
    totalEmailAlerts: number
    recentUsers: number
    recentSessions: number
  }
  sessions: {
    total: number
    active: number
    completed: number
    cancelled: number
  }
  users: {
    total: number
    byProvider: Record<string, number>
  }
}

export interface AdminUser {
  _id: string
  username: string
  email: string
  avatar: string
  provider: "github" | "google" | "local"
  isEmailVerified?: boolean
  subscriptionPlan?: "pro" | "premium" | null
  subscriptionExpiresAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminUsersResponse {
  users: AdminUser[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

interface SessionData {
  _id: string
  mentorId?: string | { username?: string; email?: string }
  menteeId?: string | { username?: string; email?: string }
  startTime: string
  endTime: string
  durationMinutes: number
  topic?: string
  status: string
  meetingLink?: string
}

interface WishlistData {
  _id: string
  organizations: string[]
  createdAt: string
  updatedAt: string
}

interface EmailAlertData {
  _id: string
  alertType: string
  program?: string
  technology?: string
  year?: number
  reminderDaysBefore?: number
  email?: string
  createdAt: string
}

export interface AdminUserDetail {
  user: AdminUser
  stats: {
    sessionsCount: number
    wishlistCount: number
    emailAlertsCount: number
  }
  recentSessions: SessionData[]
  wishlist?: WishlistData
  emailAlerts: EmailAlertData[]
}

/**
 * Fetch admin dashboard statistics
 */
export const fetchAdminStats = async (token: string): Promise<AdminStats> => {
  const response = await fetch(`${API_BASE_URL}/api/admin/stats`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 || response.status === 403) {
      throw new AuthError(
        error.message || error.error || "Authentication failed",
        response.status
      )
    }
    throw new Error(
      error.message || error.error || "Failed to fetch admin stats"
    )
  }

  return response.json()
}

/**
 * Fetch all users with pagination
 */
export const fetchAdminUsers = async (
  token: string,
  page: number = 1,
  limit: number = 50,
  search?: string,
  provider?: string
): Promise<AdminUsersResponse> => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  })
  if (search) params.append("search", search)
  if (provider) params.append("provider", provider)

  const response = await fetch(`${API_BASE_URL}/api/admin/users?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 || response.status === 403) {
      throw new AuthError(
        error.message || "Authentication failed",
        response.status
      )
    }
    throw new Error(error.message || "Failed to fetch users")
  }

  return response.json()
}

/**
 * Fetch a specific user by ID with details
 */
export const fetchAdminUserDetail = async (
  token: string,
  userId: string
): Promise<AdminUserDetail> => {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 || response.status === 403) {
      throw new AuthError(
        error.message || "Authentication failed",
        response.status
      )
    }
    throw new Error(error.message || "Failed to fetch user details")
  }

  return response.json()
}

/**
 * Update a user
 */
export const updateAdminUser = async (
  token: string,
  userId: string,
  data: { username?: string; email?: string; isEmailVerified?: boolean }
): Promise<{ message: string; user: AdminUser }> => {
  const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to update user")
  }

  return response.json()
}

/**
 * Delete a user
 */
export const deleteAdminUser = async (
  token: string,
  userId: string,
  hardDelete: boolean = false
): Promise<{ message: string }> => {
  const params = hardDelete ? "?hardDelete=true" : ""
  const response = await fetch(
    `${API_BASE_URL}/api/admin/users/${userId}${params}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to delete user")
  }

  return response.json()
}

/**
 * Fetch all sessions with pagination
 */
export const fetchAdminSessions = async (
  token: string,
  page: number = 1,
  limit: number = 50,
  status?: string
): Promise<{
  sessions: SessionData[]
  pagination: { page: number; limit: number; total: number; pages: number }
}> => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  })
  if (status) params.append("status", status)

  const response = await fetch(`${API_BASE_URL}/api/admin/sessions?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 || response.status === 403) {
      throw new AuthError(
        error.message || "Authentication failed",
        response.status
      )
    }
    throw new Error(error.message || "Failed to fetch sessions")
  }

  return response.json()
}

/**
 * Fetch all organizations with pagination
 */
export const fetchAdminOrganizations = async (
  token: string,
  page: number = 1,
  limit: number = 50,
  search?: string
): Promise<{
  organizations: Organization[]
  pagination: { page: number; limit: number; total: number; pages: number }
}> => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  })
  if (search) params.append("search", search)

  const response = await fetch(
    `${API_BASE_URL}/api/admin/organizations?${params}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 || response.status === 403) {
      throw new AuthError(
        error.message || "Authentication failed",
        response.status
      )
    }
    throw new Error(error.message || "Failed to fetch organizations")
  }

  return response.json()
}

/**
 * Fetch suggestions for admin with status filter
 */
export const fetchAdminSuggestions = async (
  token: string,
  status: string = "pending"
): Promise<{ suggestions: CommunitySuggestion[] }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/community-suggestions/admin/suggestions?status=${status}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    if (response.status === 401 || response.status === 403) {
      throw new AuthError(
        error.message || "Authentication failed",
        response.status
      )
    }
    throw new Error(error.message || "Failed to fetch suggestions")
  }

  return response.json()
}

/**
 * Update suggestion status (approve/reject)
 */
export const updateSuggestionStatus = async (
  token: string,
  id: string,
  data: {
    status: "approved" | "rejected"
    reviewNotes?: string
    suggestedValue?: string
    additionalInfo?: string
    links?: Array<{ url: string; label: string }>
  }
): Promise<{ suggestion: CommunitySuggestion; message: string }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/community-suggestions/${id}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.message || "Failed to update suggestion")
  }

  return response.json()
}

/**
 * User Activity types
 */
export interface UserActivity {
  _id: string
  user?: string
  action: string
  details?: string
  ipAddress?: string
  createdAt: string
}

export interface UserActivitiesResponse {
  activities: UserActivity[]
}

/**
 * Fetch user activities
 */
export const fetchUserActivities = async (
  token: string,
  limit: number = 50
): Promise<UserActivitiesResponse> => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/user/activities?limit=${limit}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    )

    if (!response.ok) {
      let error: AnalyticsError = {}
      try {
        error = await response.json()
      } catch {
        error = { message: `HTTP ${response.status}: ${response.statusText}` }
      }

      if (response.status === 401 || response.status === 403) {
        throw new AuthError(
          error.message || error.error || "Authentication failed",
          response.status
        )
      }
      throw new Error(
        error.message ||
          error.error ||
          `Failed to fetch user activities (${response.status})`
      )
    }

    const data = await response.json()
    return { activities: data.activities || [] }
  } catch (err) {
    // Re-throw AuthError as-is
    if (err instanceof AuthError) {
      throw err
    }
    // Wrap other errors
    if (err instanceof Error) {
      throw err
    }
    throw new Error("Failed to fetch user activities: Unknown error")
  }
}

// ==================== MENTOR API FUNCTIONS ====================

export interface Slot {
  _id: string
  mentorId:
    | string
    | { _id: string; username: string; email: string; avatar?: string }
  startTime: string
  endTime: string
  isBooked: boolean
  sessionId?: string
  createdAt: string
  updatedAt: string
}

export interface Session {
  _id: string
  mentorId:
    | string
    | { _id: string; username: string; email: string; avatar?: string }
  menteeId:
    | string
    | { _id: string; username: string; email: string; avatar?: string }
  slotId: string | { startTime: string; endTime: string }
  startTime: string
  endTime: string
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED" | "CANCELLED"
  meetingLink?: string
  rejectionReason?: string
  cancellationReason?: string
  rescheduledFrom?: string
  rescheduledTo?: string
  createdAt: string
  updatedAt: string
}

/**
 * Submit a mentor application
 */
export async function submitMentorApplication(
  token: string,
  data: {
    fullName: string
    bio: string
    expertise: string[]
    experience: string
    githubUrl?: string
    linkedinUrl?: string
    whyMentor: string
    weeklyAvailability: string
  }
): Promise<{ message: string; application: MentorApplication }> {
  const response = await fetch(`${API_BASE_URL}/api/mentor/apply`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to submit application" }))
    throw new Error(error.error || "Failed to submit mentor application")
  }

  return response.json()
}

/**
 * Get mentor application status
 */
export async function getMentorApplicationStatus(
  token: string
): Promise<{ application: MentorApplication | null }> {
  const response = await fetch(
    `${API_BASE_URL}/api/mentor/application/status`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    if (response.status === 404) {
      return { application: null }
    }
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to fetch application" }))
    throw new Error(error.error || "Failed to fetch application status")
  }

  return response.json()
}

/**
 * Update mentor application details
 */
export async function updateMentorApplication(
  token: string,
  data: Omit<Partial<MentorApplication>, "expertise"> & {
    resume?: File
    expertise?: string[] | string
  }
): Promise<{ message: string; application: MentorApplication }> {
  const formData = new FormData()

  // Add all fields to FormData
  Object.entries(data).forEach(([key, value]) => {
    if (key === "resume" && value instanceof File) {
      formData.append("resume", value)
    } else if (key !== "resume" && value !== undefined && value !== null) {
      if (key === "expertise") {
        // Send expertise as comma-separated string
        const expertiseStr = Array.isArray(value)
          ? value.join(", ")
          : String(value)
        formData.append(key, expertiseStr)
      } else {
        formData.append(key, String(value))
      }
    }
  })

  const response = await fetch(
    `${API_BASE_URL}/api/mentor/application/update`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to update application" }))
    throw new Error(
      error.error || error.message || "Failed to update application"
    )
  }

  return response.json()
}

/**
 * Create a slot (mentor only)
 */
export async function createSlot(
  token: string,
  data: { startTime: string; endTime: string }
): Promise<{ message: string; slot: Slot }> {
  const response = await fetch(`${API_BASE_URL}/api/mentor/slots`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to create slot" }))
    const errorObj = new Error(
      error.error || error.message || "Failed to create slot"
    )
    // Attach response data for better error handling
    ;(errorObj as Error & { response?: { data: unknown } }).response = {
      data: error,
    }
    throw errorObj
  }

  return response.json()
}

/**
 * Get all slots for mentor
 */
export async function getMentorSlots(
  token: string
): Promise<{ slots: Slot[] }> {
  const response = await fetch(`${API_BASE_URL}/api/mentor/slots`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to fetch slots" }))
    throw new Error(error.error || "Failed to fetch slots")
  }

  return response.json()
}

/**
 * Get available slots for booking
 */
export async function getAvailableSlots(
  mentorId?: string
): Promise<{ slots: Slot[] }> {
  const url = new URL(`${API_BASE_URL}/api/mentor/slots/available`)
  if (mentorId) {
    url.searchParams.append("mentorId", mentorId)
  }

  const response = await fetch(url.toString())

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to fetch available slots" }))
    throw new Error(error.error || "Failed to fetch available slots")
  }

  return response.json()
}

/**
 * Delete a slot (mentor only)
 */
export async function deleteSlot(
  token: string,
  slotId: string
): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/mentor/slots/${slotId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to delete slot" }))
    throw new Error(error.error || "Failed to delete slot")
  }

  return response.json()
}

/**
 * Book a slot (student action)
 */
export async function bookSlot(
  token: string,
  slotId: string
): Promise<{ message: string; session: Session }> {
  const response = await fetch(`${API_BASE_URL}/api/mentor/book`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ slotId }),
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to book slot" }))
    throw new Error(error.error || "Failed to book slot")
  }

  return response.json()
}

/**
 * Get sessions (for mentor or student)
 */
export async function getSessions(
  token: string,
  role?: "mentor" | "student",
  status?: string
): Promise<{ sessions: Session[] }> {
  const url = new URL(`${API_BASE_URL}/api/mentor/sessions`)
  if (role) url.searchParams.append("role", role)
  if (status) url.searchParams.append("status", status)

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to fetch sessions" }))
    throw new Error(error.error || "Failed to fetch sessions")
  }

  return response.json()
}

/**
 * Accept a session (mentor only)
 */
export async function acceptSession(
  token: string,
  sessionId: string,
  meetingLink?: string
): Promise<{ message: string; session: Session }> {
  const response = await fetch(
    `${API_BASE_URL}/api/mentor/sessions/${sessionId}/accept`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ meetingLink }),
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to accept session" }))
    throw new Error(error.error || "Failed to accept session")
  }

  return response.json()
}

/**
 * Reject a session (mentor only)
 */
export async function rejectSession(
  token: string,
  sessionId: string,
  rejectionReason?: string
): Promise<{ message: string; session: Session }> {
  const response = await fetch(
    `${API_BASE_URL}/api/mentor/sessions/${sessionId}/reject`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ rejectionReason }),
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to reject session" }))
    throw new Error(error.error || "Failed to reject session")
  }

  return response.json()
}

/**
 * Reschedule a session (mentor only)
 */
export async function rescheduleSession(
  token: string,
  sessionId: string,
  data: { newStartTime: string; newEndTime: string; meetingLink?: string }
): Promise<{ message: string; session: Session }> {
  const response = await fetch(
    `${API_BASE_URL}/api/mentor/sessions/${sessionId}/reschedule`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to reschedule session" }))
    throw new Error(error.error || "Failed to reschedule session")
  }

  return response.json()
}

/**
 * Cancel a session (mentor or student)
 */
export async function cancelSession(
  token: string,
  sessionId: string,
  cancellationReason?: string
): Promise<{ message: string; session: Session }> {
  const response = await fetch(
    `${API_BASE_URL}/api/mentor/sessions/${sessionId}/cancel`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ cancellationReason }),
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to cancel session" }))
    throw new Error(error.error || "Failed to cancel session")
  }

  return response.json()
}

/**
 * Register as a mentor (public route, no auth required)
 */
export async function registerMentor(
  formData: FormData
): Promise<{ message: string; application: MentorApplication }> {
  const response = await fetch(`${API_BASE_URL}/api/mentor/register`, {
    method: "POST",
    body: formData,
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to register" }))
    throw new Error(
      error.error || error.message || "Failed to register as mentor"
    )
  }

  return response.json()
}

/**
 * Mentor Application types
 */
export interface MentorApplication {
  _id: string
  email: string
  fullName: string
  collegeName?: string
  degree?: string
  year?: string
  major?: string
  experience: string
  openSourceContributions?: string
  githubUrl?: string
  linkedinUrl?: string
  resumePath?: string
  bio?: string
  expertise?: string[]
  whyMentor?: string
  weeklyAvailability?: string
  additionalInfo?: string
  status: "PENDING" | "APPROVED" | "REJECTED"
  userId?: {
    _id: string
    username: string
    email: string
  }
  reviewedBy?: {
    _id: string
    username: string
    email: string
  }
  reviewedAt?: string
  reviewNotes?: string
  createdAt: string
  updatedAt: string
}

/**
 * Fetch mentor applications (admin only)
 */
export async function fetchMentorApplications(
  token: string,
  status?: "PENDING" | "APPROVED" | "REJECTED"
): Promise<{ applications: MentorApplication[] }> {
  const url = status
    ? `${API_BASE_URL}/api/mentor/applications?status=${status}`
    : `${API_BASE_URL}/api/mentor/applications`

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to fetch applications" }))
    throw new Error(error.error || "Failed to fetch mentor applications")
  }

  return response.json()
}

/**
 * Approve mentor application (admin only)
 */
export async function approveMentorApplication(
  token: string,
  applicationId: string
): Promise<{ message: string; application: MentorApplication }> {
  const response = await fetch(
    `${API_BASE_URL}/api/mentor/applications/${applicationId}/approve`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to approve application" }))
    throw new Error(
      error.error || error.message || "Failed to approve mentor application"
    )
  }

  return response.json()
}

/**
 * Reject mentor application (admin only)
 */
export async function rejectMentorApplication(
  token: string,
  applicationId: string,
  reviewNotes?: string
): Promise<{ message: string; application: MentorApplication }> {
  const response = await fetch(
    `${API_BASE_URL}/api/mentor/applications/${applicationId}/reject`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reviewNotes }),
    }
  )

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to reject application" }))
    throw new Error(
      error.error || error.message || "Failed to reject mentor application"
    )
  }

  return response.json()
}

// ==================== Payment API Functions ====================

export interface PaymentOrder {
  orderId: string
  amount: number
  currency: string
  paymentId: string
}

export interface Payment {
  _id: string
  userId: string
  type: "subscription" | "mentor_listing" | "service"
  razorpayOrderId: string
  razorpayPaymentId?: string
  amount: number
  commission?: number
  mentorReceives?: number
  metadata?: {
    mentorId?: string
    serviceId?: string
    planType?: "pro" | "premium"
    duration?: "monthly" | "quarterly" | "half-yearly"
    isUpgrade?: boolean
    currentPlan?: "pro" | "premium"
    teamSize?: number
    teamMemberEmails?: string[]
    generatedPromoCodes?: Array<{
      email: string
      promoCode: string
      promoCodeId: string
    }>
  }
  promoCode?: {
    code: string
    discountAmount: number
    promoCodeId?: string
  }
  originalAmount?: number
  status: "pending" | "success" | "failed" | "refunded"
  createdAt: string
  updatedAt: string
}

export interface PaymentHistoryResponse {
  payments: Payment[]
}

/**
 * Create a Razorpay payment order
 */
export const createPaymentOrder = async (
  token: string,
  data: {
    type: "subscription" | "mentor_listing" | "service"
    planType?: "pro" | "premium"
    duration?: "monthly" | "quarterly" | "half-yearly"
    mentorId?: string
    serviceId?: string
    isUpgrade?: boolean
    promoCode?: string
    teamSize?: number
    teamMemberEmails?: string[]
  }
): Promise<PaymentOrder> => {
  const response = await fetch(`${API_BASE_URL}/api/payments/create-order`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const status = response.status
    const statusText = response.statusText
    let error
    let responseText = ""

    try {
      responseText = await response.text()
      console.error("Payment order error - Status:", status, statusText)
      console.error("Payment order error - Response text:", responseText)

      if (responseText) {
        try {
          error = JSON.parse(responseText)
        } catch {
          // Not JSON, use text as error
          error = { message: responseText }
        }
      } else {
        error = {}
      }
    } catch (e) {
      console.error("Error reading response:", e)
      error = {}
    }

    console.error("Payment order error object:", error)
    const errorMessage =
      error.message ||
      error.error ||
      statusText ||
      `HTTP ${status}: Failed to create payment order`
    throw new Error(errorMessage)
  }

  return response.json()
}

/**
 * Verify payment after Razorpay checkout
 */
export const verifyPayment = async (
  token: string,
  data: {
    razorpay_order_id: string
    razorpay_payment_id: string
    razorpay_signature: string
  }
): Promise<{ message: string; payment: Payment }> => {
  const response = await fetch(`${API_BASE_URL}/api/payments/verify`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to verify payment")
  }

  return response.json()
}

/**
 * Get payment history
 */
export const fetchPaymentHistory = async (
  token: string
): Promise<PaymentHistoryResponse> => {
  const response = await fetch(`${API_BASE_URL}/api/payments/history`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch payment history")
  }

  return response.json()
}

// ==================== Mentor API Functions ====================

export interface MentorService {
  _id: string
  name: string
  price: number
  description?: string
  duration?: number
  isActive: boolean
}

export interface Mentor {
  _id: string
  userId: {
    _id: string
    username: string
    email: string
    avatar: string
  }
  listingPaidTill?: string
  services: MentorService[]
  bio?: string
  expertise?: string[]
  rating?: number
  totalEarnings: number
  pendingPayouts: number
  createdAt: string
  updatedAt: string
}

export interface MentorEarnings {
  totalEarnings: number
  pendingPayouts: number
  payouts: Array<{
    _id: string
    amount: number
    status: "pending" | "completed" | "failed"
    createdAt: string
  }>
}

/**
 * Get mentor profile
 */
export const fetchMentorProfile = async (token: string): Promise<Mentor> => {
  const response = await fetch(`${API_BASE_URL}/api/mentors/profile`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch mentor profile")
  }

  return response.json()
}

/**
 * Get public mentor profile
 */
export const fetchPublicMentor = async (mentorId: string): Promise<Mentor> => {
  const response = await fetch(`${API_BASE_URL}/api/mentors/${mentorId}`)

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch mentor")
  }

  return response.json()
}

/**
 * Add a mentor service
 */
export const addMentorService = async (
  token: string,
  service: {
    name: string
    price: number
    description?: string
    duration?: number
  }
): Promise<{ message: string; service: MentorService }> => {
  const response = await fetch(`${API_BASE_URL}/api/mentors/services`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(service),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to add service")
  }

  return response.json()
}

/**
 * Update a mentor service
 */
export const updateMentorService = async (
  token: string,
  serviceId: string,
  updates: {
    name?: string
    price?: number
    description?: string
    duration?: number
    isActive?: boolean
  }
): Promise<{ message: string; service: MentorService }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/mentors/services/${serviceId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to update service")
  }

  return response.json()
}

/**
 * Delete a mentor service
 */
export const deleteMentorService = async (
  token: string,
  serviceId: string
): Promise<{ message: string }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/mentors/services/${serviceId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to delete service")
  }

  return response.json()
}

/**
 * Get mentor earnings
 */
export const fetchMentorEarnings = async (
  token: string
): Promise<MentorEarnings> => {
  const response = await fetch(`${API_BASE_URL}/api/mentors/earnings`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch earnings")
  }

  return response.json()
}

// ==================== Admin Payment API Functions ====================

export interface AdminPaymentStats {
  revenue: {
    total: number
    subscription: number
    listing: number
    service: number
  }
  commission: {
    total: number
  }
  payouts: {
    total: number
    pending: number
    completed: number
  }
}

export interface Payout {
  _id: string
  mentorId: {
    _id: string
    username: string
    email: string
  }
  amount: number
  status: "pending" | "completed" | "failed"
  paymentId?: Payment
  notes?: string
  processedAt?: string
  createdAt: string
  updatedAt: string
}

export interface AdminPayment extends Omit<Payment, "userId"> {
  userId:
    | {
        _id: string
        username: string
        email: string
      }
    | string
}

export interface AdminPaymentsResponse {
  payments: AdminPayment[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export interface AdminPayoutsResponse {
  payouts: Payout[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export interface CommissionConfig {
  _id?: string
  type: "percentage" | "flat"
  value: number
  isActive: boolean
}

/**
 * Get admin payment statistics
 */
export const fetchAdminPaymentStats = async (
  token: string
): Promise<AdminPaymentStats> => {
  const response = await fetch(`${API_BASE_URL}/api/admin/payments/stats`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch payment stats")
  }

  return response.json()
}

/**
 * Get all payments (admin)
 */
export const fetchAdminPayments = async (
  token: string,
  params?: {
    type?: string
    status?: string
    page?: number
    limit?: number
  }
): Promise<AdminPaymentsResponse> => {
  const queryParams = new URLSearchParams()
  if (params?.type) queryParams.append("type", params.type)
  if (params?.status) queryParams.append("status", params.status)
  if (params?.page) queryParams.append("page", params.page.toString())
  if (params?.limit) queryParams.append("limit", params.limit.toString())

  const response = await fetch(
    `${API_BASE_URL}/api/admin/payments?${queryParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch payments")
  }

  return response.json()
}

/**
 * Get all payouts (admin)
 */
export const fetchAdminPayouts = async (
  token: string,
  params?: {
    status?: string
    page?: number
    limit?: number
  }
): Promise<AdminPayoutsResponse> => {
  const queryParams = new URLSearchParams()
  if (params?.status) queryParams.append("status", params.status)
  if (params?.page) queryParams.append("page", params.page.toString())
  if (params?.limit) queryParams.append("limit", params.limit.toString())

  const response = await fetch(
    `${API_BASE_URL}/api/admin/payouts?${queryParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch payouts")
  }

  return response.json()
}

/**
 * Complete a payout (admin)
 */
export const completePayout = async (
  token: string,
  payoutId: string,
  notes?: string
): Promise<{ message: string; payout: Payout }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/payouts/${payoutId}/complete`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ notes }),
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to complete payout")
  }

  return response.json()
}

/**
 * Get commission configuration (admin)
 */
export const fetchCommissionConfig = async (
  token: string
): Promise<CommissionConfig> => {
  const response = await fetch(`${API_BASE_URL}/api/admin/commission`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch commission config")
  }

  return response.json()
}

/**
 * Update commission configuration (admin)
 */
export const updateCommissionConfig = async (
  token: string,
  config: {
    type: "percentage" | "flat"
    value: number
    isActive: boolean
  }
): Promise<{ message: string; config: CommissionConfig }> => {
  const response = await fetch(`${API_BASE_URL}/api/admin/commission`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(config),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to update commission config")
  }

  return response.json()
}

// ==================== Promo Code API Functions ====================

export interface PromoCode {
  _id: string
  code: string
  description?: string
  discountType: "percentage" | "fixed"
  discountValue: number
  minAmount?: number
  maxDiscount?: number
  validFrom: string
  validUntil: string
  usageLimit?: number
  usedCount: number
  applicableTo: {
    subscription?: boolean
    mentor_listing?: boolean
    service?: boolean
  }
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminPromoCodesResponse {
  promoCodes: PromoCode[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

/**
 * Get all promo codes (admin)
 */
export const fetchAdminPromoCodes = async (
  token: string,
  params?: {
    page?: number
    limit?: number
    isActive?: boolean
  }
): Promise<AdminPromoCodesResponse> => {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.append("page", params.page.toString())
  if (params?.limit) queryParams.append("limit", params.limit.toString())
  if (params?.isActive !== undefined)
    queryParams.append("isActive", params.isActive.toString())

  const response = await fetch(
    `${API_BASE_URL}/api/admin/promo-codes?${queryParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to fetch promo codes")
  }

  return response.json()
}

/**
 * Create a promo code (admin)
 */
export const createAdminPromoCode = async (
  token: string,
  promoCode: {
    code: string
    type: "percentage" | "flat"
    value: number
    maxUses?: number
    expiresAt?: Date
    isActive?: boolean
  }
): Promise<{ message: string; promoCode: PromoCode }> => {
  const response = await fetch(`${API_BASE_URL}/api/admin/promo-codes`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(promoCode),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to create promo code")
  }

  return response.json()
}

/**
 * Update a promo code (admin)
 */
export const updateAdminPromoCode = async (
  token: string,
  promoCodeId: string,
  updates: {
    code?: string
    type?: "percentage" | "flat"
    value?: number
    maxUses?: number
    expiresAt?: Date
    isActive?: boolean
  }
): Promise<{ message: string; promoCode: PromoCode }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/promo-codes/${promoCodeId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to update promo code")
  }

  return response.json()
}

/**
 * Delete a promo code (admin)
 */
export const deleteAdminPromoCode = async (
  token: string,
  promoCodeId: string
): Promise<{ message: string }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/promo-codes/${promoCodeId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to delete promo code")
  }

  return response.json()
}

/**
 * Update admin user subscription
 */
export const updateAdminUserSubscription = async (
  token: string,
  userId: string,
  subscription: {
    subscriptionPlan?: "pro" | "premium" | null
    subscriptionExpiresAt?: Date | null
  }
): Promise<{ message: string; user: AdminUser }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/users/${userId}/subscription`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(subscription),
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to update user subscription")
  }

  return response.json()
}

/**
 * Validate promo code
 */
export const validatePromoCode = async (
  token: string,
  code: string
): Promise<{ valid: boolean; promoCode?: PromoCode; message?: string }> => {
  const response = await fetch(
    `${API_BASE_URL}/api/payments/validate-promo-code`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code }),
    }
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || "Failed to validate promo code")
  }

  return response.json()
}
