/**
 * Normalizes topic names to clean, consistent format
 * Removes descriptions, extra text, and standardizes common topic names
 */

/**
 * Normalizes a topic string by:
 * 1. Removing descriptions after common separators (:, -, |, /, etc.)
 * 2. Trimming whitespace
 * 3. Removing special characters from start/end
 * 4. Capitalizing properly
 */
export function normalizeTopic(topic: string): string {
  if (!topic || typeof topic !== "string") {
    return "";
  }

  let cleaned = topic.trim();

  // Remove text that starts with special characters (quotes, commas, slashes, hash, etc.)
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

  // Limit to first 4 words if too long (likely contains description)
  const words = cleaned.split(/\s+/);
  if (words.length > 4) {
    cleaned = words.slice(0, 4).join(" ");
  }

  // Capitalize properly
  return capitalizeWords(cleaned);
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
 * Normalizes an array of topics
 */
export function normalizeTopics(topics: string[]): string[] {
  return topics.map(normalizeTopic).filter((topic) => topic.length > 0);
}
