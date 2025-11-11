import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import slugify from "slugify";

dotenv.config();

interface ESoCProject {
  name: string;
  organization: string;
  description: string;
  categories: string[];
  technologies: string[];
  website?: string;
  github?: string;
  applicationDeadline?: string;
  projectType?: string; // "Applied Project" or regular
}

const esoC2025Projects: ESoCProject[] = [
  {
    name: "Causal Learning for Time Series",
    organization: "Electrolux",
    description:
      "Build the open source AI landscape for causal AI in time series, with applications across supply chain management and retail! In collaboration with, and sponsored by Electrolux.",
    categories: ["AI", "Causal Learning"],
    technologies: ["Python", "Time Series", "Causal Learning", "AI"],
    projectType: "Applied Project",
    applicationDeadline: "June 12",
  },
  {
    name: "open source AI for drug discovery",
    organization: "ecoSPECS",
    description:
      "Build open source AI for drug discovery, accelerating aptamer design for diagnostic and medical applications! Sponsored by German engineering services provider ecoSPECS.",
    categories: ["AI", "Biotech"],
    technologies: ["Python", "AI", "Biotech", "Drug Discovery"],
    projectType: "Applied Project",
    applicationDeadline: "May 14",
  },
  {
    name: "pgmpy - The Causal Learning Library for Python",
    organization: "pgmpy",
    description:
      "Contribute to pgmpy, the Python library for causal learning! Help implementing cutting edge causal learning algorithms, improve interopability, and enhance the user experience.",
    categories: ["AI", "Machine Learning", "Causal Learning"],
    technologies: ["Python", "Machine Learning", "Causal Learning"],
    github: "https://github.com/pgmpy/pgmpy",
    website: "https://www.pgmpy.org/",
    applicationDeadline: "May 14",
  },
  {
    name: "skore - Elevate ML Development with Built-in Recommended Practices",
    organization: "skore",
    description:
      "Contribute to skore, the scikit-learn sidekick! Help improve data visualization in skore by implementing more displays, a Plotly display backend and providing access to underlying display data.",
    categories: ["AI", "Machine Learning", "Data Visualization"],
    technologies: ["Python", "scikit-learn", "Plotly", "Data Visualization"],
    github: "https://github.com/skore/skore",
    website: "https://skore.readthedocs.io/",
    applicationDeadline: "Apr 26",
  },
  {
    name: "pixi - Package Management Made Easy",
    organization: "pixi",
    description:
      "Contribute to pixi, the universal package manager! Help improve user experience, build user interfaces, and extend scope to more programming languages!",
    categories: ["Packaging"],
    technologies: ["Lua", "Ruby", "Python", "Package Management"],
    github: "https://github.com/prefix-dev/pixi",
    website: "https://pixi.sh/",
    applicationDeadline: "Apr 26",
  },
  {
    name: "rattler-build - Rust Crates for Mamba & Conda Packages",
    organization: "rattler",
    description:
      "Contribute to rattler, fast mamba packager! Work on rattler-build to implement build process mechanisms, parallelize package installation, and improve the user experience.",
    categories: ["Packaging"],
    technologies: ["Rust", "Python", "Mamba", "Conda"],
    github: "https://github.com/prefix-dev/rattler",
    website: "https://prefix.dev/",
    applicationDeadline: "Apr 26",
  },
  {
    name: "Gradient-Free-Optimizers & hyperactive - the python toolboxes for optimization",
    organization: "hyperactive",
    description:
      "Contribute to Gradient-Free-Optimizers & hyperactive! Help improve the Python toolboxes for optimization and data collection. Projects include implementing new optimizers, improving documentation, and more!",
    categories: ["Machine Learning", "Optimization"],
    technologies: ["Python", "Optimization"],
    github: "https://github.com/SimonBlanke/Gradient-Free-Optimizers",
    website: "https://github.com/SimonBlanke/hyperactive",
    applicationDeadline: "Apr 26",
  },
  {
    name: "ecoSPECS - AI for biotechnological cleanroom design",
    organization: "ecoSPECS",
    description:
      "Build AI for design and equipment qualification of cleanrooms for biotech and pharmacological applications! Work with German engineering services provider ecoSPECS to fundamentally accelerate qualification processes in drug development, production, and monitoring worldwide.",
    categories: ["AI", "Biotech"],
    technologies: ["Python", "AI", "Biotech"],
    projectType: "Applied Project",
    applicationDeadline: "Apr 9",
  },
  {
    name: "sktime - The unified framework for machine learning with time series",
    organization: "sktime",
    description:
      "Contribute to sktime! sktime offers a unified API for forecasting, classification, detection, and other learning tasks. Exciting projects are available in the areas of deep learning, foundation models, probabilistic forecasting, and more.",
    categories: ["AI", "Machine Learning", "Time Series"],
    technologies: ["Python", "Machine Learning", "Time Series"],
    github: "https://github.com/sktime/sktime",
    website: "https://www.sktime.org/",
    applicationDeadline: "Apr 7",
  },
  {
    name: "pytorch-forecasting & dsip-ts",
    organization: "pytorch-forecasting",
    description:
      "Deep learning for time series forecasting made easy with PyTorch. Projects are available, focusing on improving model interfaces, upgrading the package to include foundation models, and more!",
    categories: ["AI", "Deep Learning", "Time Series"],
    technologies: ["Python", "PyTorch", "Deep Learning", "Time Series"],
    github: "https://github.com/jdb78/pytorch-forecasting",
    website: "https://pytorch-forecasting.readthedocs.io/",
    applicationDeadline: "Apr 7",
  },
];

// Affiliated organizations (for reference, may not have projects)
const affiliatedOrgs = [
  {
    name: "prophetverse",
    github: "https://github.com/ourownstory/prophetverse",
    website: "https://github.com/ourownstory/prophetverse",
  },
  {
    name: "pykalman",
    github: "https://github.com/pykalman/pykalman",
    website: "https://pykalman.github.io/",
  },
  {
    name: "scikit-base",
    github: "https://github.com/sktime/skbase",
    website: "https://www.skbase.org/",
  },
  {
    name: "scikit-learn",
    github: "https://github.com/scikit-learn/scikit-learn",
    website: "https://scikit-learn.org/",
  },
  {
    name: "skpro",
    github: "https://github.com/sktime/skpro",
    website: "https://github.com/sktime/skpro",
  },
  {
    name: "skrub",
    github: "https://github.com/skrub-data/skrub",
    website: "https://skrub-data.github.io/skrub/",
  },
];

async function importESoC2025Data() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    console.log("📊 Starting ESoC 2025 Data Import...");
    console.log(`📋 Processing ${esoC2025Projects.length} projects...\n`);

    // Group projects by organization
    const organizationsMap = new Map<
      string,
      {
        name: string;
        description: string;
        website?: string;
        github?: string;
        category: string;
        topics: string[];
        technologies: Set<string>;
        projects: Array<{
          title: string;
          description: string;
          categories: string[];
          technologies: string[];
          applicationDeadline?: string;
          projectType?: string;
        }>;
      }
    >();

    for (const project of esoC2025Projects) {
      const orgName = project.organization;

      if (!organizationsMap.has(orgName)) {
        organizationsMap.set(orgName, {
          name: orgName,
          description: "",
          website: project.website,
          github: project.github,
          category: project.categories[0] || "Other",
          topics: [...project.categories],
          technologies: new Set<string>(),
          projects: [],
        });
      }

      const org = organizationsMap.get(orgName)!;

      // Update org info if we have better data
      if (project.website && !org.website) {
        org.website = project.website;
      }
      if (project.github && !org.github) {
        org.github = project.github;
      }
      if (project.description && !org.description) {
        org.description = project.description;
      }

      // Add technologies
      project.technologies.forEach((tech) => {
        if (tech && tech.trim()) {
          org.technologies.add(tech.trim().toLowerCase());
        }
      });

      // Add topics
      project.categories.forEach((cat) => {
        if (cat && !org.topics.includes(cat)) {
          org.topics.push(cat);
        }
      });

      // Add project
      org.projects.push({
        title: project.name,
        description: project.description,
        categories: project.categories,
        technologies: project.technologies,
        applicationDeadline: project.applicationDeadline,
        projectType: project.projectType,
      });
    }

    console.log(`📊 Found ${organizationsMap.size} organizations`);
    console.log("💾 Importing to MongoDB...\n");

    const usedSlugs = new Set<string>();

    for (const [orgName, orgData] of organizationsMap.entries()) {
      // Generate unique slug
      let baseSlug = slugify(orgName, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Extract GitHub URL
      const githubUrl =
        orgData.github ||
        (orgData.website && orgData.website.includes("github.com") ? orgData.website : null);

      // Build year data for 2025
      const yearData: Record<number, any> = {
        2025: {
          projects_url: orgData.website || `https://summerofcode.eu/`,
          num_projects: orgData.projects.length,
          projects: orgData.projects.map((p) => ({
            title: p.title,
            description: p.description,
            code_url: githubUrl || undefined,
            project_url: orgData.website || `https://summerofcode.eu/`,
            application_deadline: p.applicationDeadline,
            project_type: p.projectType,
          })),
        },
      };

      // Check if organization exists
      let existingOrg = await Organization.findOne({ slug: uniqueSlug });
      if (!existingOrg) {
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${orgName}$`, "i") },
        });
      }

      if (existingOrg) {
        // Update existing organization
        let esoCParticipation = existingOrg.participation.find((p) => p.program === "ESoC");

        if (esoCParticipation) {
          // Add year if not present
          if (!esoCParticipation.years.includes(2025)) {
            esoCParticipation.years.push(2025);
            esoCParticipation.years.sort((a, b) => b - a);
          }

          // Update year data
          if (!esoCParticipation.yearData) {
            esoCParticipation.yearData = {};
          }
          Object.assign(esoCParticipation.yearData, yearData);
        } else {
          existingOrg.participation.push({
            program: "ESoC",
            years: [2025],
            yearData: yearData,
          });
        }

        // Update other fields
        if (orgData.website && !existingOrg.url) {
          existingOrg.url = orgData.website;
        }
        if (githubUrl && !existingOrg.github_url) {
          existingOrg.github_url = githubUrl;
        }
        if (orgData.description && !existingOrg.description) {
          existingOrg.description = orgData.description;
        }

        existingOrg.technologies = [
          ...new Set([...existingOrg.technologies, ...Array.from(orgData.technologies)]),
        ];
        existingOrg.topics = [...new Set([...existingOrg.topics, ...orgData.topics])];

        await existingOrg.save();
        console.log(`✅ Updated: ${orgName} (${orgData.projects.length} projects)`);
      } else {
        // Create new organization
        const newOrg = new Organization({
          name: orgName,
          slug: uniqueSlug,
          url: orgData.website || `https://summerofcode.eu/`,
          description:
            orgData.description || `${orgName} participates in European Summer of Code 2025.`,
          category: orgData.category,
          topics: orgData.topics,
          technologies: Array.from(orgData.technologies),
          participation: [
            {
              program: "ESoC",
              years: [2025],
              yearData: yearData,
            },
          ],
          github_url: githubUrl,
        });

        await newOrg.save();
        console.log(`✅ Created: ${orgName} (${orgData.projects.length} projects)`);
      }
    }

    console.log("\n✅ Successfully imported ESoC 2025 data!");
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing ESoC 2025 data:", error);
    process.exit(1);
  }
}

importESoC2025Data();
