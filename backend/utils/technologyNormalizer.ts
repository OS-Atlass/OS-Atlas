/**
 * Normalizes technology names to clean, consistent format
 * Removes descriptions, extra text, and standardizes common technology names
 * Preserves distinct technologies (e.g., "Python" and "C++" remain separate)
 */

// Technology name mappings for standardization (preserves distinct technologies)
const technologyMappings: Record<string, string> = {
  // Programming Languages
  python: "Python",
  "c++": "C++",
  cpp: "C++",
  "c/c++": "C++",
  c: "C",
  java: "Java",
  javascript: "JavaScript",
  js: "JavaScript",
  typescript: "TypeScript",
  ts: "TypeScript",
  rust: "Rust",
  go: "Go",
  golang: "Go",
  ruby: "Ruby",
  php: "PHP",
  swift: "Swift",
  kotlin: "Kotlin",
  scala: "Scala",
  r: "R",
  "r-project": "R",
  perl: "Perl",
  lua: "Lua",
  dart: "Dart",
  elixir: "Elixir",
  erlang: "Erlang",
  haskell: "Haskell",
  ocaml: "OCaml",
  coq: "Coq",
  clojure: "Clojure",
  fsharp: "F#",
  "f#": "F#",

  // Web Technologies
  html: "HTML",
  css: "CSS",
  react: "React",
  vue: "Vue.js",
  vuejs: "Vue.js",
  angular: "Angular",
  node: "Node.js",
  nodejs: "Node.js",
  "node.js": "Node.js",
  django: "Django",
  flask: "Flask",
  express: "Express",
  nextjs: "Next.js",
  "next.js": "Next.js",
  nuxt: "Nuxt.js",
  svelte: "Svelte",

  // Databases
  postgresql: "PostgreSQL",
  postgres: "PostgreSQL",
  mysql: "MySQL",
  mongodb: "MongoDB",
  redis: "Redis",
  sqlite: "SQLite",
  sql: "SQL",
  cassandra: "Cassandra",
  elasticsearch: "Elasticsearch",

  // DevOps & Tools
  docker: "Docker",
  kubernetes: "Kubernetes",
  k8s: "Kubernetes",
  git: "Git",
  github: "GitHub",
  gitlab: "GitLab",
  jenkins: "Jenkins",
  ci: "CI/CD",
  cicd: "CI/CD",
  "github-actions": "GitHub Actions",
  "github actions": "GitHub Actions",
  terraform: "Terraform",
  ansible: "Ansible",
  prometheus: "Prometheus",
  grafana: "Grafana",

  // Frameworks & Libraries
  tensorflow: "TensorFlow",
  pytorch: "PyTorch",
  opencv: "OpenCV",
  opengl: "OpenGL",
  vulkan: "Vulkan",
  qt: "Qt",
  gtk: "GTK",
  electron: "Electron",
  ros: "ROS",
  gazebo: "Gazebo",

  // Other common technologies
  linux: "Linux",
  android: "Android",
  ios: "iOS",
  web: "Web",
  api: "API",
  rest: "REST",
  graphql: "GraphQL",
  websocket: "WebSocket",
  ssh: "SSH",
  assembly: "Assembly",
  gpu: "GPU",
  ai: "AI",
  ml: "Machine Learning",
  "machine learning": "Machine Learning",
};

// Technologies to exclude (unwanted/generic/not useful for filtering)
// Only exclude truly generic terms that aren't specific technologies
const excludedTechnologies = new Set([
  // Very generic terms
  "video",
  "audio",
  "image",
  "text",
  "file",
  "test",
  "testing",
  "debug",
  "debugging",
  "build",
  "compile",
  "deploy",
  "server",
  "client",
  "application",
  "app",
  "program",
  "project",
  "code",
  "software",
  "hardware",
  "system",
  "platform",
  "tool",
  "toolkit",
  "service",
  "storage",
  "cache",
  "network",
  "protocol",
  "interface",
  "architecture",
  "design",
  "pattern",
  "algorithm",
  "structure",
  "format",
  "standard",
  "specification",
  "documentation",
  "wiki",
  "blog",
  "website",
  "internet",
  "online",
  "offline",
  "local",
  "remote",
  "distributed",
  "parallel",
  "concurrent",
  "async",
  "sync",
  "streaming",
  "batch",
  "event",
  "message",
  "queue",
  "pub",
  "sub",
  "function",
  "procedure",
  "routine",
  "macro",
  "template",
  "generic",
  "type",
  "class",
  "object",
  "instance",
  "variable",
  "constant",
  "parameter",
  "argument",
  "return",
  "value",
  "reference",
  "pointer",
  "array",
  "list",
  "vector",
  "map",
  "dictionary",
  "set",
  "tree",
  "graph",
  "stack",
  "queue",
  "heap",
  "node",
  "edge",
  "path",
  "cycle",
  "vertex",
  "arc",
  "forest",
  "method",
  "approach",
  "methodology",
  "practice",
  "convention",
  "guideline",
  "principle",
  "rule",
  "policy",
  "strategy",
  "tactic",
  "technique",
]);

/**
 * Checks if a technology should be excluded
 */
function shouldExcludeTechnology(technology: string): boolean {
  const lower = technology.toLowerCase().trim();

  // Check exact match
  if (excludedTechnologies.has(lower)) {
    return true;
  }

  // Check if it's a very short generic word (1-2 characters, but keep important ones)
  if (
    lower.length <= 2 &&
    ![
      "c",
      "r",
      "go",
      "ai",
      "ml",
      "ui",
      "ux",
      "api",
      "sdk",
      "ssl",
      "tls",
      "dns",
      "tcp",
      "udp",
      "ip",
      "http",
      "json",
      "xml",
      "yaml",
      "csv",
      "tsv",
      "html",
      "css",
      "js",
      "ts",
    ].includes(lower)
  ) {
    return true;
  }

  // Check if it's too generic (contains excluded words as whole words)
  for (const excluded of excludedTechnologies) {
    if (excluded.length > 3 && lower === excluded) {
      return true;
    }
  }

  return false;
}

/**
 * Normalizes a technology string by:
 * 1. Removing descriptions after common separators (:, -, |, /, etc.)
 * 2. Trimming whitespace
 * 3. Removing special characters from start/end
 * 4. Standardizing common technology names
 * 5. Preserving distinct technologies
 */
export function normalizeTechnology(technology: string): string {
  if (!technology || typeof technology !== "string") {
    return "";
  }

  let cleaned = technology.trim().toLowerCase();

  // Check if this technology should be excluded
  if (shouldExcludeTechnology(cleaned)) {
    return "";
  }

  // Remove text that starts with special characters (quotes, commas, slashes, hash, etc.)
  cleaned = cleaned
    .replace(/^["'`«»„‚]/g, "") // Remove leading quotes
    .replace(/["'`«»„‚]$/g, "") // Remove trailing quotes
    .replace(/^[,/\\|#@$%^&*+=<>?~`]/g, "") // Remove leading special chars
    .replace(/[,/\\|#@$%^&*+=<>?~`]$/g, "") // Remove trailing special chars
    .trim();

  // Handle special cases first (before removing separators)
  // "c/c++" should become "C++", not split
  if (cleaned === "c/c++" || cleaned === "c/cpp") {
    return "C++";
  }

  // Remove descriptions after common separators (but preserve technologies with slashes like "c/c++")
  const separators = [":", " - ", " | ", " – ", " — ", ", "];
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

  // Limit to first 3 words if too long (likely contains description)
  const words = cleaned.split(/\s+/);
  if (words.length > 3) {
    cleaned = words.slice(0, 3).join(" ");
  }

  // Check if we have an exact mapping for this technology first
  if (technologyMappings[cleaned]) {
    return technologyMappings[cleaned];
  }

  // Check for partial matches (but be very careful not to merge distinct technologies)
  // Only match if the cleaned string is a complete word match or exact substring
  // Don't match "c" when we have "c++" - they are different technologies
  for (const [key, value] of Object.entries(technologyMappings)) {
    // Exact match already handled above
    if (cleaned === key) continue;

    // Only do partial match if:
    // 1. The key is longer and contains the cleaned string as a complete word, OR
    // 2. The cleaned string contains the key as a complete word
    // Use word boundaries to avoid matching "c" in "c++"
    const wordBoundaryRegex = new RegExp(
      `\\b${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
      "i"
    );
    if (
      wordBoundaryRegex.test(cleaned) ||
      new RegExp(`\\b${cleaned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(key)
    ) {
      // But skip if both are single characters or very short (to avoid "c" matching "c++")
      if (cleaned.length <= 2 && key.length <= 2 && cleaned !== key) {
        continue;
      }
      // Skip if one contains special characters that the other doesn't (e.g., "c" vs "c++")
      if (
        (cleaned.includes("+") || cleaned.includes("#") || cleaned.includes("/")) !==
        (key.includes("+") || key.includes("#") || key.includes("/"))
      ) {
        continue;
      }
      return value;
    }
  }

  // For unmapped technologies, capitalize properly but preserve special characters like "C++"
  if (cleaned.includes("++")) {
    return cleaned
      .split(/\s+/)
      .map((word) => {
        if (word === "c++" || word === "cpp") return "C++";
        return word[0].toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(" ");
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
 * Normalizes an array of technologies
 */
export function normalizeTechnologies(technologies: string[]): string[] {
  return technologies.map(normalizeTechnology).filter((tech) => tech.length > 0);
}
