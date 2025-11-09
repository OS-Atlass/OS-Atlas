// lib/types.ts

export type ProgramName = "GSoC" | "LFX" | "SoB" | "ESoC";

export interface Participation {
  program: ProgramName;
  years: number[];
}

export interface Organization {
  id: string; // e.g., "aflplusplus"
  name: string; // e.g., "AFLplusplus"
  logoUrl?: string; // URL to the logo image
  description: string;
  // Tags for filtering
  categories: string[]; // e.g., ["Security", "Web", "AI", "Bitcoin"]
  technologies: string[]; // e.g., ["c++", "fuzzing", "qemu", "python", "rust"]
  // Array of programs this org has participated in
  participation: Participation[];
  websiteUrl: string; // Link to the org's main page or GSoC page
}

