/**
 * Utility functions for normalizing category names
 * Matches backend normalization logic
 */

// Function to normalize category names - matches backend normalization
export function normalizeCategoryName(category: string): string {
  if (!category || typeof category !== "string") {
    return "Other"
  }

  let cleaned = category.trim()

  // Remove text that starts with special characters (quotes, commas, slashes, hash, etc.)
  // This handles cases like: "Category", /Category, #Category, Category, etc.
  cleaned = cleaned
    .replace(/^["'`«»„‚]/g, "") // Remove leading quotes
    .replace(/["'`«»„‚]$/g, "") // Remove trailing quotes
    .replace(/^[,/\\|#@$%^&*+=<>?~`]/g, "") // Remove leading special chars
    .replace(/[,/\\|#@$%^&*+=<>?~`]$/g, "") // Remove trailing special chars
    .trim()

  // Remove descriptions after common separators
  const separators = [":", " - ", " | ", " – ", " — ", ", ", " / ", " /", "/ "]
  for (const sep of separators) {
    const index = cleaned.indexOf(sep)
    if (index > 0) {
      cleaned = cleaned.substring(0, index).trim()
      break
    }
  }

  // Remove common description patterns
  cleaned = cleaned
    .replace(/\s*\([^)]*\)\s*/g, "") // Remove text in parentheses
    .replace(/\s*\[[^\]]*\]\s*/g, "") // Remove text in brackets
    .replace(/\s*\{[^}]*\}\s*/g, "") // Remove text in braces
    .replace(/^["'`«»„‚]/g, "") // Remove any remaining leading quotes
    .replace(/["'`«»„‚]$/g, "") // Remove any remaining trailing quotes
    .replace(/^[,/\\|#@$%^&*+=<>?~`]/g, "") // Remove any remaining leading special chars
    .replace(/[,/\\|#@$%^&*+=<>?~`]$/g, "") // Remove any remaining trailing special chars
    .trim()

  // Limit to first 4 words if too long (likely contains description)
  const words = cleaned.split(/\s+/)
  if (words.length > 4) {
    cleaned = words.slice(0, 4).join(" ")
  }

  // Common category mappings for standardization
  const categoryMappings: Record<string, string> = {
    "artificial intelligence": "Artificial Intelligence",
    ai: "Artificial Intelligence",
    "machine learning": "Machine Learning",
    ml: "Machine Learning",
    "deep learning": "Deep Learning",
    "web development": "Web Development",
    "web dev": "Web Development",
    web: "Web Development",
    frontend: "Frontend Development",
    backend: "Backend Development",
    "full stack": "Full Stack Development",
    fullstack: "Full Stack Development",
    cloud: "Cloud Computing",
    "cloud computing": "Cloud Computing",
    devops: "DevOps",
    blockchain: "Blockchain",
    cryptocurrency: "Cryptocurrency",
    web3: "Web3",
    "mobile development": "Mobile Development",
    mobile: "Mobile Development",
    android: "Android Development",
    ios: "iOS Development",
    "data science": "Data Science",
    "data analytics": "Data Analytics",
    "big data": "Big Data",
    science: "Science",
    "science and medicine": "Science",
    medicine: "Science",
    cybersecurity: "Cybersecurity",
    security: "Security",
    "game development": "Game Development",
    gaming: "Game Development",
    iot: "Internet of Things",
    "internet of things": "Internet of Things",
    "embedded systems": "Embedded Systems",
    "operating systems": "Operating Systems",
    os: "Operating Systems",
  }

  const lowerCleaned = cleaned.toLowerCase()

  // Special handling: "data science" should map to "Data Science", not "Science"
  // Check for "data science" first before general "science" mapping
  if (
    lowerCleaned.includes("data science") ||
    lowerCleaned === "data science"
  ) {
    // This will be handled by categoryMappings below
  } else if (lowerCleaned.includes("science") || lowerCleaned === "science") {
    // Map general "science" to "Science" (not "Data Science")
    if (categoryMappings[lowerCleaned]) {
      return categoryMappings[lowerCleaned]
    }
    // Check for partial matches for science
    for (const [key, value] of Object.entries(categoryMappings)) {
      if (
        value === "Science" &&
        (lowerCleaned.includes(key) || key.includes(lowerCleaned))
      ) {
        return value
      }
    }
  }

  // Check for exact match
  if (categoryMappings[lowerCleaned]) {
    return categoryMappings[lowerCleaned]
  }

  // Check for partial matches (but avoid matching "science" when it's "data science")
  for (const [key, value] of Object.entries(categoryMappings)) {
    if (
      value === "Data Science" &&
      (lowerCleaned.includes(key) || key.includes(lowerCleaned))
    ) {
      return value
    }
    if (
      value !== "Science" &&
      value !== "Data Science" &&
      (lowerCleaned.includes(key) || key.includes(lowerCleaned))
    ) {
      return value
    }
  }

  // Capitalize properly if no mapping found
  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (word.length === 0) return word
      return word[0].toUpperCase() + word.slice(1).toLowerCase()
    })
    .join(" ")
}
