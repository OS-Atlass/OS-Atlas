import dotenv from "dotenv";
import mongoose from "mongoose";
import Organization from "../../models/Organization.js";
import slugify from "slugify";

dotenv.config();

interface SoBOrganization {
  name: string;
  description: string;
  technologies: string[];
  category?: string;
  topics?: string[];
}

const sob2025Orgs: SoBOrganization[] = [
  {
    name: "Alby",
    description:
      "Alby is a versatile wallet for your browser to transact on the Lightning Network. It supports logins without passwords to access Bitcoin Lightning applications and lets you connect your own wallets.",
    technologies: ["Javascript", "Typescript", "React"],
    topics: ["Design", "UX"],
  },
  {
    name: "Angor",
    description: "A decentralized P2P funding protocol built on Bitcoin and Nostr.",
    technologies: ["C#", "Javascript", "React"],
    topics: ["UX"],
  },
  {
    name: "Ark",
    description:
      "Ark Labs unleashes Bitcoin's hidden power. The Ark protocol removes barriers and extends what Bitcoin can do, without compromising on security and ease of use.",
    technologies: ["Rust", "Go"],
  },
  {
    name: "BDK",
    description:
      "Bitcoin Development Kit (BDK) is a library that allows you to seamlessly build cross-platform Bitcoin wallets without worrying about bitcoin internals.",
    technologies: ["Rust", "Shell"],
  },
  {
    name: "Bitcoin Core",
    description:
      "An open-source project which maintains and releases Bitcoin client software. It is a direct descendant of the original Bitcoin software client released by Satoshi Nakamoto after he published the famous Bitcoin whitepaper.",
    technologies: ["C++", "Python"],
  },
  {
    name: "Bitcoin Dev Project",
    description: "Resources and support for bitcoin open source development.",
    technologies: ["Javascript", "Typescript", "Python"],
    topics: ["Design", "UX", "Copywriting", "Content"],
  },
  {
    name: "Bitcoin-Fuzz",
    description:
      "Bitcoinfuzz is a project which applies differential fuzzing between Bitcoin projects.",
    technologies: ["C++", "Rust", "Go"],
  },
  {
    name: "Bitcoin-Keeper",
    description:
      "A secure bitcoin key management app built on bitcoin ethos, industrial standards and cutting edge UX.",
    technologies: [],
    topics: ["Design", "UX", "Content"],
  },
  {
    name: "Bitcoin-Tribe",
    description:
      "Tribe RGB is a next-generation platform dedicated to empowering users with full control over their digital assets, including Bitcoin and RGB collectibles.",
    technologies: [],
    topics: ["Design", "UX", "Content"],
  },
  {
    name: "braidpool",
    description: "A scalable peer to peer bitcoin mining pool with support for hashrate futures.",
    technologies: ["Rust", "C++", "Python", "React"],
  },
  {
    name: "Breez",
    description:
      "Breez is realizing the future of bitcoin by opening the world of peer-to-peer payments to people and apps.",
    technologies: ["Rust"],
  },
  {
    name: "Caravan",
    description: "Open source tools for building bitcoin wallets.",
    technologies: ["Typescript", "React"],
  },
  {
    name: "ChatBTC",
    description:
      "ChatBTC is designed to help you learn about bitcoin technology and the history of how it was built.",
    technologies: ["Javascript", "Typescript"],
  },
  {
    name: "Coinswap",
    description:
      "Functioning, minimal-viable binaries and libraries to perform a trustless, p2p Maxwell-Belcher Coinswap Protocol",
    technologies: ["Rust"],
  },
  {
    name: "Cypherock",
    description: "An open-source hardware wallet and firmware solution.",
    technologies: ["C", "Typescript", "React", "Javascript"],
    topics: ["Design", "UX"],
  },
  {
    name: "Demand",
    description: "The first fully StratumV2 Bitcoin Mining Pool.",
    technologies: ["Rust"],
  },
  {
    name: "Fedimint",
    description: "Fedimint is an experimental implementation of a federated chaumian mint.",
    technologies: ["Rust", "Javascript", "Typescript"],
  },
  {
    name: "Formstr",
    description: "A forms application, built on top of nostr",
    technologies: ["React", "Typescript"],
  },
  {
    name: "Galoy",
    description:
      "Galoy is an open source banking platform for accelerating Bitcoin and Lightning adoption in communities and institutions around the world.",
    technologies: ["Rust"],
    topics: ["Design", "UX"],
  },
  {
    name: "Jam",
    description:
      "Jam is a front-end for JoinMarket, a privacy-focused bitcoin software that uses a peer-to-peer marketplace to facilitate collaborative transactions.",
    technologies: ["Typescript", "React"],
  },
  {
    name: "lampo",
    description: "An experimental implementation of a tiny lightning node.",
    technologies: ["Rust"],
  },
  {
    name: "Lightning-Network",
    description:
      "A decentralized network using smart contract functionality in the blockchain to enable instant payments across a network of participants.",
    technologies: ["Rust", "C", "Go"],
  },
  {
    name: "LN History",
    description: "A tool to work with the history of the Lightning Network (LN)",
    technologies: ["C#"],
  },
  {
    name: "LND",
    description: "An implementation of a Lightning Network node in Go.",
    technologies: ["Go"],
  },
  {
    name: "lnprototest",
    description: "Lightning BOLT Protocol Test Framework",
    technologies: ["Python"],
  },
  {
    name: "Nostr Components",
    description: "Take Nostr content beyond Nostr clients - embed it anywhere on the internet.",
    technologies: ["Javascript", "Typescript"],
  },
  {
    name: "P2Pool",
    description: "P2Poolv2 is a blockchain to decentralised bitcoin mining.",
    technologies: ["Rust"],
  },
  {
    name: "Saving Satoshi",
    description: "An interactive role-playing game (RPG) about bitcoin tech.",
    technologies: [],
    topics: ["Design", "UX", "Content"],
  },
  {
    name: "SeedSigner",
    description:
      "A powerful, air-gapped, DIY Bitcoin hardware wallet project focused on sovereignty and verifiability",
    technologies: ["Python"],
    topics: ["Design", "Content", "Copywriting"],
  },
  {
    name: "Shopstr",
    description:
      "A global, decentralized Nostr marketplace to buy and sell anything, anywhere, anytime, anonymously with Bitcoin.",
    technologies: ["Typescript"],
  },
  {
    name: "VLS",
    description: "Improving Lightning security with fully validated remote signing.",
    technologies: ["Rust"],
  },
  {
    name: "Zeus",
    description:
      "An open-source, self-custodial Bitcoin wallet that gives you full control over how you make payments.",
    technologies: ["Javascript", "Typescript", "React Native"],
  },
];

// Map organizations to their GitHub/website URLs
const orgUrls: Record<string, string> = {
  Alby: "https://github.com/getAlby/lightning-browser-extension",
  Angor: "https://github.com/angor",
  Ark: "https://github.com/ark-labs",
  BDK: "https://github.com/bitcoindevkit/bdk",
  "Bitcoin Core": "https://github.com/bitcoin/bitcoin",
  "Bitcoin Dev Project": "https://github.com/bitcoin-dev-project",
  "Bitcoin-Fuzz": "https://github.com/bitcoin-core/qa-assets",
  "Bitcoin-Keeper": "https://github.com/bitcoin-keeper",
  "Bitcoin-Tribe": "https://github.com/bitcoin-tribe",
  braidpool: "https://github.com/braidpool",
  Breez: "https://github.com/breez/breezmobile",
  Caravan: "https://github.com/unchained-capital/caravan",
  ChatBTC: "https://github.com/chatbtc",
  Coinswap: "https://github.com/coinswap-space",
  Cypherock: "https://github.com/cypherock",
  Demand: "https://github.com/stratum-mining",
  Fedimint: "https://github.com/fedimint/fedimint",
  Formstr: "https://github.com/formstr",
  Galoy: "https://github.com/GaloyMoney/galoy",
  Jam: "https://github.com/jam-apps/jam",
  lampo: "https://github.com/vincenzopalazzo/lampo",
  "Lightning-Network": "https://github.com/lightningnetwork",
  "LN History": "https://github.com/lnhistory",
  LND: "https://github.com/lightningnetwork/lnd",
  lnprototest: "https://github.com/lightning/bolts",
  "Nostr Components": "https://github.com/nostr-components",
  P2Pool: "https://github.com/p2pool/p2pool",
  "Saving Satoshi": "https://github.com/saving-satoshi",
  SeedSigner: "https://github.com/SeedSigner/seedsigner",
  Shopstr: "https://github.com/shopstr",
  VLS: "https://github.com/lightningdevkit/validating-lightning-signer",
  Zeus: "https://github.com/ZeusLN/zeus",
};

// Extract topics from organization and description
function extractTopics(org: SoBOrganization): string[] {
  const topics: string[] = ["Bitcoin", "Open Source"];
  const desc = org.description.toLowerCase();
  const name = org.name.toLowerCase();

  if (name.includes("lightning") || desc.includes("lightning") || name.includes("ln"))
    topics.push("Lightning Network");
  if (name.includes("wallet") || desc.includes("wallet")) topics.push("Wallet");
  if (name.includes("core") || desc.includes("bitcoin core")) topics.push("Bitcoin Core");
  if (desc.includes("explorer") || name.includes("mempool") || name.includes("esplora"))
    topics.push("Block Explorer");
  if (
    desc.includes("payment") ||
    name.includes("btcpay") ||
    name.includes("alby") ||
    name.includes("shopstr")
  )
    topics.push("Payment Processing");
  if (name.includes("mining") || desc.includes("mining") || name.includes("pool"))
    topics.push("Mining");
  if (
    desc.includes("design") ||
    desc.includes("ui") ||
    desc.includes("ux") ||
    org.topics?.includes("Design")
  )
    topics.push("Design");
  if (desc.includes("cli")) topics.push("CLI");
  if (
    desc.includes("mobile") ||
    desc.includes("ios") ||
    desc.includes("android") ||
    desc.includes("react native")
  )
    topics.push("Mobile");
  if (desc.includes("p2p") || desc.includes("peer")) topics.push("P2P");
  if (desc.includes("fuzz") || desc.includes("testing")) topics.push("Testing");
  if (desc.includes("nostr")) topics.push("Nostr");
  if (desc.includes("hardware") || desc.includes("wallet")) topics.push("Hardware Wallet");

  // Add topics from the org data
  if (org.topics) {
    org.topics.forEach((t) => topics.push(t));
  }

  return [...new Set(topics)];
}

async function importSoB2025Manual() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ Connected to MongoDB");

    console.log(`📊 Processing ${sob2025Orgs.length} organizations for Summer of Bitcoin 2025...`);

    // Clear existing SoB 2025 data
    await Organization.updateMany(
      { "participation.program": "SoB", "participation.years": 2025 },
      { $pull: { participation: { program: "SoB", years: 2025 } } }
    );
    console.log("🗑️  Cleared existing SoB 2025 participation data");

    const organizationsToInsert: any[] = [];
    const usedSlugs = new Set<string>();

    for (const orgData of sob2025Orgs) {
      // Generate unique slug
      let baseSlug = slugify(orgData.name, { lower: true, strict: true });
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }
      usedSlugs.add(uniqueSlug);

      // Normalize technologies (lowercase)
      const technologies = orgData.technologies.map((t) => t.toLowerCase());

      // Extract topics
      const topics = extractTopics(orgData);

      // Check if organization already exists (try both exact match and slug match)
      let existingOrg = await Organization.findOne({ slug: uniqueSlug });
      if (!existingOrg) {
        // Try to find by name (case-insensitive)
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${orgData.name}$`, "i") },
        });
      }

      // Also try normalized names (e.g., "Bitcoin-Core" vs "Bitcoin Core")
      if (!existingOrg) {
        const normalizedName = orgData.name.replace(/-/g, " ").replace(/\s+/g, " ").trim();
        existingOrg = await Organization.findOne({
          name: { $regex: new RegExp(`^${normalizedName}$`, "i") },
        });
      }

      if (existingOrg) {
        // Update existing organization
        const sobParticipation = existingOrg.participation.find((p) => p.program === "SoB");

        if (sobParticipation) {
          if (!sobParticipation.years.includes(2025)) {
            sobParticipation.years.push(2025);
            sobParticipation.years.sort((a, b) => b - a);
          }

          if (!sobParticipation.yearData) {
            sobParticipation.yearData = {};
          }
          sobParticipation.yearData[2025] = {
            projects_url:
              orgUrls[orgData.name] || `https://www.summerofbitcoin.org/program-details/2025`,
            num_projects: 0, // No projects yet for 2025
            projects: [],
          };
        } else {
          existingOrg.participation.push({
            program: "SoB",
            years: [2025],
            yearData: {
              2025: {
                projects_url:
                  orgUrls[orgData.name] || `https://www.summerofbitcoin.org/program-details/2025`,
                num_projects: 0,
                projects: [],
              },
            },
          });
        }

        // Update description if better one is available
        if (
          orgData.description &&
          (!existingOrg.description || existingOrg.description.length < orgData.description.length)
        ) {
          existingOrg.description = orgData.description;
        }

        // Update technologies and topics
        existingOrg.technologies = [...new Set([...existingOrg.technologies, ...technologies])];
        existingOrg.topics = [...new Set([...existingOrg.topics, ...topics])];

        await existingOrg.save();
        console.log(`✅ Updated existing organization: ${orgData.name}`);
      } else {
        // Create new organization
        const newOrg: any = {
          name: orgData.name,
          slug: uniqueSlug,
          url: orgUrls[orgData.name] || `https://www.summerofbitcoin.org/program-details/2025`,
          description: orgData.description,
          category: orgData.category || "Other",
          topics: topics,
          technologies: technologies,
          participation: [
            {
              program: "SoB" as const,
              years: [2025],
              yearData: {
                2025: {
                  projects_url:
                    orgUrls[orgData.name] || `https://www.summerofbitcoin.org/program-details/2025`,
                  num_projects: 0, // No projects yet for 2025
                  projects: [],
                },
              },
            },
          ],
        };

        organizationsToInsert.push(newOrg);
      }
    }

    // Insert new organizations
    if (organizationsToInsert.length > 0) {
      console.log(`💾 Inserting ${organizationsToInsert.length} new organizations...`);
      await Organization.insertMany(organizationsToInsert);
      console.log("✅ Successfully imported new SoB 2025 organizations!");
    }

    console.log(`✅ Successfully imported Summer of Bitcoin 2025 organizations!`);
    console.log(`   - ${sob2025Orgs.length} organizations`);
    console.log(`   - Organizations are ready for 2025 program`);
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
}

importSoB2025Manual();
