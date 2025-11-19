/**
 * Utility functions for normalizing topic names
 * Matches backend normalization logic
 */

// Function to normalize topic names - matches backend normalization
export function normalizeTopicName(topic: string): string {
  if (!topic || typeof topic !== "string") {
    return ""
  }

  let cleaned = topic.trim()

  // Remove text that starts with special characters (quotes, commas, slashes, hash, etc.)
  // This handles cases like: "Topic", /Topic, #Topic, Topic, etc.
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

  // Capitalize properly
  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (word.length === 0) return word
      return word[0].toUpperCase() + word.slice(1).toLowerCase()
    })
    .join(" ")
}
