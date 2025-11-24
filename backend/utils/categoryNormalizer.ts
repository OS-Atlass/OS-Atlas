/**
 * Normalizes category names to clean, consistent format
 * Removes descriptions, extra text, and standardizes common category names
 */

// Common category mappings for standardization
const categoryMappings: Record<string, string> = {
  // AI/ML variations
  "artificial intelligence": "Artificial Intelligence",
  ai: "Artificial Intelligence",
  "machine learning": "Machine Learning",
  ml: "Machine Learning",
  "deep learning": "Deep Learning",
  "neural networks": "Neural Networks",

  // Web development
  "web development": "Web Development",
  "web dev": "Web Development",
  web: "Web Development",
  frontend: "Frontend Development",
  backend: "Backend Development",
  "full stack": "Full Stack Development",
  fullstack: "Full Stack Development",

  // Cloud/DevOps
  cloud: "Cloud Computing",
  "cloud computing": "Cloud Computing",
  devops: "DevOps",
  infrastructure: "Infrastructure",

  // Blockchain
  blockchain: "Blockchain",
  cryptocurrency: "Cryptocurrency",
  web3: "Web3",

  // Mobile
  "mobile development": "Mobile Development",
  mobile: "Mobile Development",
  android: "Android Development",
  ios: "iOS Development",

  // Data
  "data science": "Data Science",
  "data analytics": "Data Analytics",
  "big data": "Big Data",

  // Science (distinct from Data Science)
  science: "Science",
  "science and medicine": "Science",
  medicine: "Science",

  // Security
  cybersecurity: "Cybersecurity",
  security: "Security",

  // Other common ones
  "game development": "Game Development",
  gaming: "Game Development",
  iot: "Internet of Things",
  "internet of things": "Internet of Things",
  "embedded systems": "Embedded Systems",
  "operating systems": "Operating Systems",
  os: "Operating Systems",
};

// Categories to keep (tech-focused)
const allowedCategories = new Set([
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Neural Networks",
  "Web Development",
  "Frontend Development",
  "Backend Development",
  "Full Stack Development",
  "Cloud Computing",
  "DevOps",
  "Infrastructure",
  "Blockchain",
  "Cryptocurrency",
  "Web3",
  "Mobile Development",
  "Android Development",
  "iOS Development",
  "Data Science",
  "Data Analytics",
  "Big Data",
  "Science",
  "Cybersecurity",
  "Security",
  "Game Development",
  "Internet of Things",
  "Embedded Systems",
  "Operating Systems",
]);

// Categories to map to "Other"
const categoriesToOther = [
  "end user applications",
  "programming languages",
  "media",
  "social and communication",
  "development tools",
  "other",
];

/**
 * Normalizes a category string by:
 * 1. Removing descriptions after common separators (:, -, |)
 * 2. Trimming whitespace
 * 3. Standardizing common category names
 * 4. Capitalizing properly
 * 5. Mapping non-tech categories to "Other"
 */
export function normalizeCategory(category: string): string {
  if (!category || typeof category !== "string") {
    return "Other";
  }

  let cleaned = category.trim();

  // Remove text that starts with special characters (quotes, commas, slashes, hash, etc.)
  // This handles cases like: "Category", /Category, #Category, Category, etc.
  cleaned = cleaned
    .replace(/^["'`«»„‚]/g, "") // Remove leading quotes
    .replace(/["'`«»„‚]$/g, "") // Remove trailing quotes
    .replace(/^[,/\\|#@$%^&*+=<>?~`]/g, "") // Remove leading special chars
    .replace(/[,/\\|#@$%^&*+=<>?~`]$/g, "") // Remove trailing special chars
    .trim();

  // Remove descriptions after common separators
  const separators = [":", " - ", " | ", " – ", " — ", ", ", " / ", " /", "/ "];
  for (const sep of separators) {
    const index = cleaned.indexOf(sep);
    if (index > 0) {
      cleaned = cleaned.substring(0, index).trim();
      break;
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
    .trim();

  // Limit to first 3-4 words if too long (likely contains description)
  const words = cleaned.split(/\s+/);
  if (words.length > 4) {
    cleaned = words.slice(0, 4).join(" ");
  }

  // Convert to lowercase for mapping lookup
  const lowerCleaned = cleaned.toLowerCase();

  // Special handling: "data science" should map to "Data Science", not "Science"
  // Check for "data science" first before general "science" mapping
  if (lowerCleaned.includes("data science") || lowerCleaned === "data science") {
    // This will be handled by categoryMappings below
  } else if (lowerCleaned.includes("science") || lowerCleaned === "science") {
    // Map general "science" to "Science" (not "Data Science")
    if (categoryMappings[lowerCleaned]) {
      const normalized = categoryMappings[lowerCleaned];
      return allowedCategories.has(normalized) ? normalized : "Other";
    }
  }

  // Check if this category should be mapped to "Other"
  for (const otherCat of categoriesToOther) {
    if (
      lowerCleaned === otherCat ||
      lowerCleaned.includes(otherCat) ||
      otherCat.includes(lowerCleaned)
    ) {
      return "Other";
    }
  }

  // Check if we have a mapping for this category
  if (categoryMappings[lowerCleaned]) {
    const normalized = categoryMappings[lowerCleaned];
    // Only return if it's in allowed categories, otherwise map to "Other"
    return allowedCategories.has(normalized) ? normalized : "Other";
  }

  // Check for partial matches (e.g., "ai and ml" -> "Artificial Intelligence")
  for (const [key, value] of Object.entries(categoryMappings)) {
    if (lowerCleaned.includes(key) || key.includes(lowerCleaned)) {
      // Only return if it's in allowed categories, otherwise map to "Other"
      return allowedCategories.has(value) ? value : "Other";
    }
  }

  // Capitalize properly if no mapping found
  const capitalized = capitalizeWords(cleaned);

  // If the capitalized version is in allowed categories, return it
  // Otherwise, map to "Other"
  return allowedCategories.has(capitalized) ? capitalized : "Other";
}

/**
 * Capitalizes words in a string (Title Case)
 */
function capitalizeWords(str: string): string {
  return str
    .split(/\s+/)
    .map((word) => {
      if (word.length === 0) return word;
      return word[0].toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

/**
 * Normalizes an array of categories
 */
export function normalizeCategories(categories: string[]): string[] {
  return categories.map(normalizeCategory);
}

/**
 * Reverse mapping: database values -> normalized values
 * This helps us find what database values map to a normalized category
 */
const reverseCategoryMapping: Record<string, string[]> = {
  "Web Development": ["Web", "web", "WEB", "web dev", "Web Dev", "web development"],
  "Data Science": ["Data", "data", "DATA", "data science", "Data Science"],
  "Cloud Computing": [
    "Infrastructure and cloud",
    "infrastructure and cloud",
    "Infrastructure And Cloud",
    "cloud",
    "Cloud",
    "CLOUD",
    "cloud computing",
  ],
  Security: ["Security", "security", "SECURITY", "cybersecurity", "Cybersecurity"],
  "Operating Systems": ["Operating systems", "operating systems", "Operating Systems", "os", "OS"],
  "Science and Medicine": ["Science and medicine", "science and medicine", "Science And Medicine"],
  "End User Applications": [
    "End user applications",
    "end user applications",
    "End User Applications",
  ],
  "Programming Languages": [
    "Programming languages",
    "programming languages",
    "Programming Languages",
  ],
  Media: ["Media", "media", "MEDIA"],
  "Social and Communication": [
    "Social and communication",
    "social and communication",
    "Social And Communication",
  ],
  "Development Tools": ["Development tools", "development tools", "Development Tools"],
};

/**
 * Given a normalized category name, returns all possible database values
 * that would normalize to this category. This is used for filtering.
 *
 * Example: "Web Development" -> ["Web", "web", "WEB", "web dev", ...]
 * Example: "Data Science" -> ["Data", "data", "DATA", ...]
 */
export function getPossibleCategoryValues(normalizedCategory: string): string[] {
  if (!normalizedCategory || typeof normalizedCategory !== "string") {
    return [];
  }

  const possibleValues = new Set<string>();
  const normalizedLower = normalizedCategory.toLowerCase();

  // Add the normalized value itself and its variations
  possibleValues.add(normalizedCategory);
  possibleValues.add(normalizedCategory.toLowerCase());
  possibleValues.add(normalizedCategory.toUpperCase());

  // Add title case version
  const titleCase = normalizedCategory
    .split(/\s+/)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
  possibleValues.add(titleCase);

  // Check reverse mapping first (database -> normalized)
  if (reverseCategoryMapping[normalizedCategory]) {
    reverseCategoryMapping[normalizedCategory].forEach((val) => possibleValues.add(val));
  }

  // Find all keys in categoryMappings that map to this normalized value
  for (const [key, value] of Object.entries(categoryMappings)) {
    if (value.toLowerCase() === normalizedLower) {
      // Add the key and its variations
      possibleValues.add(key);
      possibleValues.add(key.toLowerCase());
      possibleValues.add(key.toUpperCase());
      // Add title case version
      possibleValues.add(
        key
          .split(/\s+/)
          .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
          .join(" ")
      );
    }
  }

  // Handle specific database values that normalize to common categories
  // "Web" in database -> "Web Development" in UI
  if (normalizedLower.includes("web development") || normalizedLower === "web") {
    possibleValues.add("Web");
    possibleValues.add("web");
    possibleValues.add("WEB");
  }

  // "Data" in database -> "Data Science" in UI
  if (normalizedLower.includes("data science") || normalizedLower === "data") {
    possibleValues.add("Data");
    possibleValues.add("data");
    possibleValues.add("DATA");
  }

  // "Infrastructure and cloud" in database -> "Cloud Computing" in UI
  if (normalizedLower.includes("cloud computing") || normalizedLower.includes("infrastructure")) {
    possibleValues.add("Infrastructure and cloud");
    possibleValues.add("infrastructure and cloud");
    possibleValues.add("Infrastructure And Cloud");
  }

  // "Operating systems" in database -> "Operating Systems" in UI
  if (normalizedLower.includes("operating systems") || normalizedLower === "os") {
    possibleValues.add("Operating systems");
    possibleValues.add("operating systems");
    possibleValues.add("Operating Systems");
  }

  // "Science" in database -> "Science" in UI (distinct from "Data Science")
  if (normalizedLower === "science" || normalizedLower.includes("science and medicine")) {
    possibleValues.add("Science and medicine");
    possibleValues.add("science and medicine");
    possibleValues.add("Science And Medicine");
    possibleValues.add("Science");
    possibleValues.add("science");
    possibleValues.add("SCIENCE");
  }

  // "End user applications" in database
  if (
    normalizedLower.includes("end user applications") ||
    normalizedLower.includes("applications")
  ) {
    possibleValues.add("End user applications");
    possibleValues.add("end user applications");
    possibleValues.add("End User Applications");
  }

  // "Programming languages" in database
  if (normalizedLower.includes("programming languages") || normalizedLower.includes("languages")) {
    possibleValues.add("Programming languages");
    possibleValues.add("programming languages");
    possibleValues.add("Programming Languages");
  }

  // "Social and communication" in database
  if (
    normalizedLower.includes("social and communication") ||
    normalizedLower.includes("communication")
  ) {
    possibleValues.add("Social and communication");
    possibleValues.add("social and communication");
    possibleValues.add("Social And Communication");
  }

  // "Development tools" in database
  if (normalizedLower.includes("development tools") || normalizedLower.includes("tools")) {
    possibleValues.add("Development tools");
    possibleValues.add("development tools");
    possibleValues.add("Development Tools");
  }

  return Array.from(possibleValues);
}
