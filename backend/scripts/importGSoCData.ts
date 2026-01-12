import dotenv from "dotenv";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Organization from "../models/Organization.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Filter functions (simplified versions from the original repo)
const nameFilters: Record<string, string> = {
  "The Apertium Project": "Apertium",
  "AOSSIE - Australian Open Source Software Innovation and Education": "AOSSIE",
  "Berkman Center for Internet and Society": "Berkman Klein Center for Internet and Society",
  "Berkman Klein Center for Internet & Society at Harvard University":
    "Berkman Klein Center for Internet and Society",
  "Berkman Klein Center for Internet and Society at Harvard University":
    "Berkman Klein Center for Internet and Society",
  "CiviCRM LLC": "CiviCRM",
  Ceph: "Ceph Foundation",
  "Debian Project": "Debian",
  "Digital Impact Alliance": "Digital Impact Alliance (DIAL) at UN Foundation",
  "FOSSology Project": "FOSSology",
  "GENIVI Development Platform": "GENIVI Alliance",
  KDE: "KDE Community",
  "Liquid Galaxy Project": "Liquid Galaxy project",
  "OSGeo - The Open Source Geospatial Foundation": "OSGeo",
  "GFOSS - Open Technologies Alliance": "Open Technologies Alliance - GFOSS",
  "Open Technologies Aliance - GFOSS": "Open Technologies Alliance - GFOSS",
  "Open Roberta Lab": "Open Roberta",
  "Zulip Open Source Project": "Zulip",
  "Xi Editor Project": "Xi Editor",
  "VideoLAN / VLMC Project": "VideoLAN",
  "The syslog-ng project.": "syslog-ng",
  "The syslog-ng project": "syslog-ng",
  "The Eclipse Foundation": "Eclipse Foundation",
  "shogun.ml": "Shogun",
  "Shogun Machine Learning Toolbox": "Shogun",
  Robocomp: "RoboComp",
  "Apache Software Foundation": "The Apache Software Foundation",
  "Cloud Native Computing Foundation (CNCF)": "CNCF",
  GNOME: "GNOME Foundation",
  "GNU Mailman": "GNU Mailman Project",
  "Kodi Foundation": "Kodi",
};

const categoryFilters: Record<string, string> = {
  "": "Other",
};

const technologyFilters: Record<string, string[]> = {
  "app engine": ["google app engine"],
  appengine: ["google app engine"],
  "html/css": ["html", "css"],
  "html/css/js": ["html", "css", "javascript"],
  js: ["javascript"],
  javajava: ["java"],
  "javascript/html/css": ["html", "css", "javascript"],
  javascipt: ["javascript"],
  "javascript/html5/css3": ["html", "css", "javascript"],
  "java script": ["javascript"],
  "php/javascript/html": ["php", "javascript", "html"],
  "php/javascript/ajax": ["php", "javascript", "ajax"],
  "html/javascript": ["html", "javascript"],
  "c/c++": ["c", "c++"],
  "css/html": ["css", "html"],
  "web/html/css": ["web", "html", "css"],
  node: ["node.js"],
  nodejs: ["node.js"],
};

function filterName(name: string): string {
  return nameFilters[name] || name.trim();
}

function filterCategory(category: string): string {
  return categoryFilters[category] || category.trim();
}

function filterTechnologies(tech: string): string[] {
  return technologyFilters[tech.toLowerCase()] || [tech.trim()];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface YearData {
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

interface OrgJson {
  name: string;
  image_url?: string;
  image_background_color?: string;
  description: string;
  url: string;
  category: string;
  topics: string[];
  technologies: string[];
  projects_url: string;
  num_projects: number;
  projects: YearData["projects"];
  irc_channel?: string;
  contact_email?: string;
  mailing_list?: string;
  twitter_url?: string;
  blog_url?: string;
  facebook_url?: string;
  ideas_url?: string;
  guide_url?: string;
  year?: number; // Added for processing
}

const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

function normalizeUrlHost(host: string): string {
  return host.startsWith("www.") ? host.slice(4) : host;
}

function isMergePossible(org1: OrgJson, org2: OrgJson): boolean {
  if (org1.name.toUpperCase() === org2.name.toUpperCase()) {
    return true;
  }

  try {
    const url1 = new URL(org1.url);
    const url2 = new URL(org2.url);

    if (
      normalizeUrlHost(url1.host) === normalizeUrlHost(url2.host) &&
      url1.pathname === url2.pathname
    ) {
      return true;
    }
  } catch (e) {
    // Invalid URL, skip
  }

  return false;
}

async function importGSoCData() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    // Use local data folder in backend directory
    const gsocDataPath = path.join(process.cwd(), "data", "gsoc");

    // Verify data folder exists
    if (!fs.existsSync(gsocDataPath)) {
      throw new Error(`Data folder not found at: ${gsocDataPath}`);
    }

    // Map to store organizations by key (name or URL)
    const orgMap = new Map<string, OrgJson[]>();

    // Read all year files
    for (const year of YEARS) {
      const filePath = path.join(gsocDataPath, `${year}.json`);

      if (!fs.existsSync(filePath)) {
        console.log(`⚠️  Skipping ${year}.json - file not found`);
        continue;
      }

      const fileContent = fs.readFileSync(filePath, "utf-8");
      const data = JSON.parse(fileContent);

      console.log(`📖 Processing ${year}.json (${data.organizations.length} organizations)`);

      for (const org of data.organizations) {
        // Apply filters
        org.name = filterName(org.name);
        org.category = filterCategory(org.category || "");

        const filteredTopics: string[] = [];
        for (const topic of org.topics || []) {
          const trimmed = topic.trim();
          if (trimmed && !filteredTopics.includes(trimmed)) {
            filteredTopics.push(trimmed);
          }
        }
        org.topics = filteredTopics;

        const filteredTechnologies: string[] = [];
        for (const tech of org.technologies || []) {
          const techs = filterTechnologies(tech);
          for (const t of techs) {
            if (t && !filteredTechnologies.includes(t.toLowerCase())) {
              filteredTechnologies.push(t.toLowerCase());
            }
          }
        }
        org.technologies = filteredTechnologies;

        // Add year to org
        org.year = year;

        // Try to merge with existing organization
        let merged = false;
        for (const [key, orgList] of orgMap.entries()) {
          if (isMergePossible(orgList[0], org)) {
            orgList.push(org);
            merged = true;
            break;
          }
        }

        if (!merged) {
          const key = `${org.name.toLowerCase()}_${org.url}`;
          orgMap.set(key, [org]);
        }
      }
    }

    // Combine organizations and create MongoDB documents
    const organizationsToUpsert = [];
    const usedSlugs = new Set<string>();

    for (const orgList of orgMap.values()) {
      // Sort by year
      orgList.sort((a: OrgJson, b: OrgJson) => (a.year as number) - (b.year as number));

      const firstOrg = orgList[0];
      // Generate unique slug
      let baseSlug = slugify(firstOrg.name);
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      const combinedOrg: any = {
        name: firstOrg.name,
        slug: uniqueSlug,
        url: firstOrg.url,
        image_url: firstOrg.image_url,
        image_background_color: firstOrg.image_background_color,
        description: firstOrg.description,
        category: firstOrg.category,
        topics: [...new Set(orgList.flatMap((o: OrgJson) => o.topics))],
        technologies: [...new Set(orgList.flatMap((o: OrgJson) => o.technologies))],
        participation: {
          program: "GSoC" as const,
          years: orgList
            .map((o: OrgJson) => o.year as number)
            .sort((a: number, b: number) => b - a),
          yearData: {} as Record<number, any>,
        },
        irc_channel: firstOrg.irc_channel,
        contact_email: firstOrg.contact_email,
        mailing_list: firstOrg.mailing_list,
        twitter_url: firstOrg.twitter_url,
        blog_url: firstOrg.blog_url,
        facebook_url: firstOrg.facebook_url,
        ideas_url: firstOrg.ideas_url,
        guide_url: firstOrg.guide_url,
      };

      // Add year data
      for (const org of orgList) {
        const year = org.year as number;
        combinedOrg.participation.yearData[year] = {
          projects_url: org.projects_url,
          num_projects: org.num_projects || 0,
          projects: org.projects || [],
        };
      }

      organizationsToUpsert.push(combinedOrg);
    }

    // Upsert into MongoDB
    console.log(`💾 Upserting ${organizationsToUpsert.length} organizations...`);
    let createdCount = 0;
    let updatedCount = 0;

    for (const orgData of organizationsToUpsert) {
      // Check if organization exists by slug or name
      let existingOrg = await Organization.findOne({
        $or: [
          { slug: orgData.slug },
          {
            name: {
              $regex: new RegExp(`^${orgData.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
            },
          },
        ],
      });

      if (existingOrg) {
        // Update existing organization
        // Filter out GSoC from participation and replace with new one
        const otherParticipation = existingOrg.participation.filter((p) => p.program !== "GSoC");
        existingOrg.participation = [...otherParticipation, orgData.participation] as any;

        // Update basic info if missing
        if (!existingOrg.url) existingOrg.url = orgData.url;
        if (!existingOrg.image_url) existingOrg.image_url = orgData.image_url;
        if (!existingOrg.description) existingOrg.description = orgData.description;

        // Merge topics and technologies
        existingOrg.topics = [...new Set([...existingOrg.topics, ...orgData.topics])];
        existingOrg.technologies = [
          ...new Set([...existingOrg.technologies, ...orgData.technologies]),
        ];

        // Update extra links if missing
        const linkFields = [
          "irc_channel",
          "contact_email",
          "mailing_list",
          "twitter_url",
          "blog_url",
          "facebook_url",
          "ideas_url",
          "guide_url",
        ];
        for (const field of linkFields) {
          if (!existingOrg[field as keyof typeof existingOrg]) {
            (existingOrg as any)[field] = (orgData as any)[field];
          }
        }

        await existingOrg.save();
        updatedCount++;
      } else {
        // Create new organization
        const newOrg = new Organization({
          ...orgData,
          participation: [orgData.participation],
        });
        await newOrg.save();
        createdCount++;
      }

      if ((createdCount + updatedCount) % 50 === 0) {
        console.log(
          `⏳ Processed ${createdCount + updatedCount}/${organizationsToUpsert.length} organizations...`
        );
      }
    }

    console.log(
      `✅ Successfully processed GSoC data! (Created: ${createdCount}, Updated: ${updatedCount})`
    );

    process.exit(0);
  } catch (error) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
}

importGSoCData();
